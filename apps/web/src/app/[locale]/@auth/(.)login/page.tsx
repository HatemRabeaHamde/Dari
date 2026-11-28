import { AuthDialog } from "../../login/AuthDialog";
import { AuthContent } from "../../login/AuthContent";

export default function InterceptedLoginPage() {
  return <AuthDialog><AuthContent inDialog /></AuthDialog>;
}
