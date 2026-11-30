import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../Auth/useAuth.js";

const TABLE = "Account";
const COLUMNS = "id, name, email, company, invite_code, icon";
const BUCKET = "avatars";
const ICON_TYPES = ["image/png", "image/jpeg", "image/webp"];
const ICON_MAX_BYTES = 2 * 1024 * 1024;

export function useAccount() {
  const { user } = useAuth();
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from(TABLE)
      .select(COLUMNS)
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(error.message);
        else setAccount(data);
        setLoading(false);
      });
    return () => { active = false; };
  }, [user?.id]);

  // patch can contain only { name, company, icon }
  const saveAccount = async (patch) => {
    setError("");
    const { data, error } = await supabase
      .from(TABLE)
      .update(patch)
      .eq("id", user.id)
      .select(COLUMNS)
      .single();
    if (error) { setError(error.message); return false; }
    setAccount(data);

    // keeps the name in the sidebar in step
    if (patch.name !== undefined) {
      await supabase.auth.updateUser({ data: { name: patch.name } });
    }
    return true;
  };

  // uploads the picture, then saves its address in the account
  const uploadIcon = async (file) => {
    setError("");
    if (!file) return false;
    if (!ICON_TYPES.includes(file.type)) {
      setError("Use a PNG, JPG or WebP image");
      return false;
    }
    if (file.size > ICON_MAX_BYTES) {
      setError("The image must be under 2 MB");
      return false;
    }

    const extension = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `${user.id}/avatar-${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { contentType: file.type });
    if (uploadError) { setError(uploadError.message); return false; }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    const oldPath = account?.icon?.split(`/${BUCKET}/`)[1];

    const ok = await saveAccount({ icon: data.publicUrl });
    if (ok && oldPath) supabase.storage.from(BUCKET).remove([oldPath]);   // tidy up the old one
    return ok;
  };

  // makes a new invite code; the old one stops working
  const regenerateInviteCode = async () => {
    setError("");
    const { data, error } = await supabase.rpc("regenerate_invite_code");
    if (error) { setError(error.message); return false; }
    setAccount((current) => ({ ...current, invite_code: data }));
    return true;
  };

  return { account, loading, error, saveAccount, uploadIcon, regenerateInviteCode };
}