import { getTranslations } from "next-intl/server";
import { signOut } from "@/app/actions/auth";

export async function SignOutButton() {
  const t = await getTranslations("auth");
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-bold text-muted hover:bg-primary-soft hover:text-ink"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H3" />
        </svg>
        {t("signOut")}
      </button>
    </form>
  );
}
