import { greet } from "@/shared/greet/greet";

export default function HomePage() {
  return (
    <main>
      <h1>{greet("timestate")}</h1>
    </main>
  );
}
