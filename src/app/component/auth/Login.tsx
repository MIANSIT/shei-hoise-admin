import { BadgeCheck, Inbox, Store } from "lucide-react";
import { LoginForm } from "./LoginForm";
import { BrandLogo } from "../common/BrandLogo";

const HIGHLIGHTS = [
  { icon: Store, text: "Manage every shop on Shei Hoise" },
  { icon: BadgeCheck, text: "Approve payments and subscriptions" },
  { icon: Inbox, text: "Answer requests from visitors and owners" },
];

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-sm">
        <BrandLogo height={36} />
      </span>
      <div className="text-lg font-extrabold">
        Shei Hoise
        <small className="block text-xs font-normal opacity-70">Super admin</small>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-[1.1fr_1fr]">
      <section className="hidden flex-col justify-between gap-10 bg-[#14122b] bg-[radial-gradient(circle_at_90%_0,#ec489966,transparent_45%),radial-gradient(circle_at_0_100%,#6d5df6aa,transparent_55%)] p-12 text-white lg:flex">
        <Brand />
        <div>
          <h2 className="m-0 max-w-md text-4xl font-extrabold leading-tight tracking-tight text-white">
            Run the whole platform from one place
          </h2>
          <ul className="mt-8 grid list-none gap-3 p-0">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex max-w-md items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                <Icon className="h-5 w-5 shrink-0" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <small className="opacity-60">For platform owners only</small>
      </section>

      <section className="flex flex-col items-center justify-center gap-8 p-5">
        <div className="text-foreground lg:hidden">
          <Brand />
        </div>
        <div className="sh-card w-full max-w-md p-7 sm:p-9">
          <h1 className="m-0 text-2xl font-extrabold tracking-tight text-foreground">Welcome back</h1>
          <p className="mb-7 mt-1 text-sm text-muted-foreground">Sign in to the super admin panel</p>
          <LoginForm submitText="Sign in" />
        </div>
      </section>
    </div>
  );
}
