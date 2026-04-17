import { getUser } from "@/app/actions";
import { redirect } from "next/navigation";
import { EnterpriseHub } from "./EnterpriseComponents";

export const metadata = {
  title: "Enterprise Intelligence Hub",
};

export default async function EnterprisePage() {
  const user = await getUser();

  if (user?.profile?.email !== "vishunvishwakarma90211@gmail.com") {
    redirect("/");
  }

  return <EnterpriseHub />;
}
