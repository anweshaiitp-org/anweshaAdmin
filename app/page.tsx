import { redirect } from "next/navigation";

/** The proxy has already sent anyone without a staff account elsewhere. */
export default function Home() {
  redirect("/admin");
}
