import { Suspense } from "react";
import { StartChat } from "./StartChat";

export default function NewChat() {
  return <Suspense><StartChat /></Suspense>;
}
