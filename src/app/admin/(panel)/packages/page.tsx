import { redirect } from "next/navigation";

/** Packages now live inside their services. */
export default function PackagesRedirect() {
  redirect("/admin/services");
}
