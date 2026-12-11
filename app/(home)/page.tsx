import Link from "next/link";
import { AsciiController } from "@/components/ascii-controller";
import { basePath } from "@/lib/shared";
import {
  ArrowRight,
  Blocks,
  Gamepad2,
  Globe,
  Heart,
  Server,
  Star,
  Wrench,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const pillars: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Globe,
    title: "The platform",
    text: "A website where players browse and play games. Every game runs in a sandboxed frame in the browser, isolated from the platform and from other games.",
  },
  {
    icon: Zap,
    title: "The runtime",
    text: "Authoritative game servers for real-time multiplayer. They load each game’s server code on demand and let running matches finish before an update.",
  },
  {
    icon: Blocks,
    title: "Games as plugins",
    text: "Games are built with the TypeScript SDKs or the Unity and Godot adapters, then packed into a single release that any instance can install.",
  },
];

const audiences: {
  icon: LucideIcon;
  title: string;
  text: string;
  href: string;
}[] = [
  {
    icon: Server,
    title: "Self-host",
    text: "Run your own instance and install games others have built. No programming needed.",
    href: "/docs/self-hosting",
  },
  {
    icon: Gamepad2,
    title: "Build games",
    text: "Develop a game plugin with the SDKs or an engine adapter and release it.",
    href: "/docs/building",
  },
  {
    icon: Wrench,
    title: "Contribute",
    text: "Work on the platform itself: the app, the runtime, the SDKs and the infrastructure.",
    href: "/docs/contributing",
  },
];

export default function HomePage() {
  return (
    <main className="flex flex-col flex-1 w-full max-w-7xl mx-auto px-6 pb-16 md:pb-24 gap-32">
      <div className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-start gap-16 pt-6 pb-10 md:pt-10">
        <section className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
          <div className="flex flex-col items-start gap-6 text-left">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
              Multiplayer games you host yourself
            </h1>
            <p className="max-w-xl text-lg text-fd-muted-foreground">
              OpenGames is an open-source platform for multiplayer browser
              games. Anyone can run their own instance, install the games they
              like and play together on their own server.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/docs"
                className="rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground hover:opacity-90"
              >
                Read the documentation
              </Link>
              <a
                href="https://github.com/opengames-labs"
                className="group inline-flex items-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-medium hover:bg-fd-accent"
              >
                {/* gh.svg used as a mask, so it takes the text color and works in dark mode. */}
                <span
                  aria-hidden
                  className="size-4 shrink-0 bg-fd-muted-foreground transition-colors group-hover:bg-fd-foreground"
                  style={{
                    maskImage: `url(${basePath}/gh.svg)`,
                    maskSize: "contain",
                    maskRepeat: "no-repeat",
                    maskPosition: "center",
                  }}
                />
                View on GitHub
              </a>
            </div>
          </div>
          <AsciiController />
        </section>

        <section className="flex flex-col gap-8">
          <div className="text-center">
            <h2 className="text-2xl font-semibold">Find your Documentation</h2>
            <p className="mt-2 text-fd-muted-foreground">
              Pick what you want to do.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {audiences.map(({ icon: Icon, title, text, href }) => (
              <Link
                key={title}
                href={href}
                className="group rounded-xl border bg-fd-card p-6 transition-colors hover:bg-fd-accent"
              >
                <h3 className="flex items-center gap-2 font-semibold">
                  <Icon className="size-5 shrink-0 text-fd-primary" />
                  {title}
                  <ArrowRight className="ml-auto size-4 shrink-0 text-fd-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-fd-foreground" />
                </h3>
                <p className="mt-2 text-sm text-fd-muted-foreground">{text}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-8">
        <div className="text-center">
          <h2 className="text-2xl font-semibold">How it works</h2>
          <p className="mt-2 text-fd-muted-foreground">
            An OpenGames instance has three parts.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {pillars.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border bg-fd-card p-6">
              <h3 className="flex items-center gap-2 font-semibold">
                <Icon className="size-5 shrink-0 text-fd-primary" />
                {title}
              </h3>
              <p className="mt-2 text-sm text-fd-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="flex flex-col items-center gap-3 border-t pt-8 text-center text-fd-muted-foreground">
        <p className="text-sm">
          The OpenGames platform is open source under the AGPL-3.0 license.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
          <Link href="/imprint" className="hover:text-fd-foreground">
            Imprint
          </Link>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1">
            Made with{" "}
            <Heart
              className="size-3 fill-current text-red-500"
              aria-label="love"
            />
            by OpenGames Labs
          </span>
          <span aria-hidden>·</span>
          <a
            href="https://github.com/opengames-labs/app"
            className="inline-flex items-center gap-1 hover:text-fd-foreground"
          >
            <Star className="size-3" aria-hidden /> Star us on GitHub
          </a>
        </div>
      </footer>
    </main>
  );
}
