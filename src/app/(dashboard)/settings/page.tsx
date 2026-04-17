import { getUser } from "@/app/actions";
import { SettingsShell } from "./SettingsComponents";

export default async function SettingsPage() {
  const userContext = await getUser();
  const user = userContext?.profile || userContext;
  const settings = ((user as any)?.settings as Record<string, any>) ?? {};

  return <SettingsShell user={user} settings={settings} />;
}
