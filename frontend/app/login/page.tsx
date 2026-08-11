"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useAuthStore } from "../../store/authStore";
import api from "../../services/api";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post("/auth/login", data);

      const { token, user } = response.data.data;

      setAuth(token, user);

      if (user.role === "CUSTOMER") {
        router.push("/subscriptions");
      } else {
        router.push("/dashboard");
      }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Login failed. Please check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-neutral-50 text-neutral-800 dark:bg-[#070708] dark:text-white transition-colors duration-200">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-indigo-600/10 dark:bg-indigo-600/15 blur-[120px]" />
        <div className="absolute -bottom-40 -right-32 h-[500px] w-[500px] rounded-full bg-violet-600/5 dark:bg-violet-600/10 blur-[140px]" />
      </div>

      <div className="relative z-10 flex min-h-screen">
        {/* Left branding panel */}
        <section className="hidden w-1/2 flex-col justify-between border-r border-neutral-200 dark:border-white/[0.06] bg-neutral-100/30 dark:bg-white/[0.015] p-10 lg:flex xl:p-14 transition-colors">
          <div>
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-black text-white shadow-lg shadow-indigo-500/20">
                S
              </div>
              <span className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">
                Subcription Management
              </span>
            </div>
          </div>

          <div className="max-w-xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-neutral-250 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-300 backdrop-blur shadow-sm dark:shadow-none transition-colors">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              Subscription management made simple
            </div>

            <h1 className="text-4xl font-semibold leading-[1.1] tracking-[-0.04em] text-neutral-900 dark:text-white xl:text-6xl">
              Manage subscriptions.
              <br />
              <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 dark:from-indigo-300 dark:via-violet-300 dark:to-purple-300 bg-clip-text text-transparent">
                Grow with confidence.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-7 text-neutral-500 dark:text-neutral-400">
              A powerful workspace for managing customers, subscriptions,
              payments, and business operations from one elegant dashboard.
            </p>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-3">
              {[
                ["99.9%", "Uptime"],
                ["24/7", "Monitoring"],
                ["Secure", "Payments"],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-neutral-200 dark:border-white/[0.07] bg-white/80 dark:bg-white/[0.025] p-4 shadow-sm dark:shadow-none backdrop-blur-sm transition-colors"
                >
                  <div className="text-lg font-bold text-neutral-900 dark:text-white">
                    {value}
                  </div>
                  <div className="mt-1 text-xs text-neutral-500">{label}</div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-neutral-450 dark:text-neutral-600">
            © {new Date().getFullYear()} Subcription Management. All rights reserved.
          </p>
        </section>

        {/* Login section */}
        <section className="relative flex w-full items-center justify-center overflow-hidden px-5 py-10 sm:px-8 lg:w-1/2">
          {/* Background decorative glow */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute left-1/2 top-[20%] h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-indigo-600/5 dark:bg-indigo-600/10 blur-[120px]" />
          </div>

          <div className="relative z-10 w-full max-w-[470px]">
            {/* Top mini badge */}
            <div className="mb-6 flex justify-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-neutral-250 dark:border-white/[0.08] bg-white/90 dark:bg-white/[0.035] px-4 py-2 shadow-sm backdrop-blur-xl transition-colors">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span className="text-[11px] font-bold tracking-wide text-neutral-500 dark:text-neutral-400">
                  Secure workspace
                </span>
              </div>
            </div>

            {/* Login Card */}
            <div
              className="
                relative overflow-hidden
                rounded-[30px]
                border border-neutral-200 dark:border-white/[0.10]
                bg-white dark:bg-[#0d0d10]/90
                p-7
                shadow-xl dark:shadow-[0_30px_100px_rgba(0,0,0,0.45)]
                backdrop-blur-2xl
                sm:p-9
                transition-all duration-200
              "
            >
              {/* Top accent line in dark mode */}
              <div className="absolute left-1/2 top-0 h-px w-1/2 -translate-x-1/2 bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent dark:via-indigo-400/70" />

              <div className="relative z-10">
                {/* Icon */}
                <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-neutral-200 dark:border-indigo-400/20 bg-neutral-50 dark:bg-gradient-to-br dark:from-indigo-500/15 dark:to-purple-500/10 shadow-sm dark:shadow-[0_0_35px_rgba(99,102,241,0.12)] transition-colors">
                  <svg
                    width="23"
                    height="23"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="text-indigo-600 dark:text-indigo-300"
                  >
                    <path
                      d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M10 17l5-5-5-5M15 12H3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {/* Heading */}
                <div className="mb-8">
                  <h2 className="text-[30px] font-bold tracking-tight text-neutral-900 dark:text-white">
                    Welcome back
                  </h2>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                    Sign in to access your subscription workspace and manage
                    everything from one place.
                  </p>
                </div>

                {/* Error */}
                {error && (
                  <div className="mb-6 rounded-2xl border border-rose-500/20 bg-rose-500/[0.07] px-4 py-3 text-sm text-rose-600 dark:text-rose-300">
                    {error}
                  </div>
                )}

                {/* Form */}
                <form
                  onSubmit={handleSubmit(onSubmit)}
                  className="flex flex-col gap-5"
                >
                  {/* Email */}
                  <div>
                    <Input
                      label="Email address"
                      type="email"
                      placeholder="you@example.com"
                      error={errors.email?.message}
                      {...register("email")}
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <div className="relative">
                      <Input
                        label="Password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        error={errors.password?.message}
                        {...register("password")}
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        className="
                          absolute
                          right-3
                          top-[41px]
                          flex
                          h-8
                          w-8
                          -translate-y-1/2
                          items-center
                          justify-center
                          rounded-lg
                          text-neutral-400
                          dark:text-neutral-500
                          transition-all
                          duration-200
                          hover:bg-neutral-100 dark:hover:bg-white/[0.06]
                          hover:text-indigo-600 dark:hover:text-indigo-300
                          focus:outline-none
                        "
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            className="text-current"
                          >
                            <path d="M3 3l18 18" />
                            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                            <path d="M9.9 4.2A10.7 10.7 0 0 1 12 4c5 0 8.5 4 9.5 6" />
                            <path d="M6.6 6.6C4.5 8 3.3 9.7 2.5 10.8c1 2 4.5 6 9.5 6" />
                          </svg>
                        ) : (
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            className="text-current"
                          >
                            <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                            <circle cx="12" cy="12" r="2.5" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Remember / Forgot */}
                  <div className="flex items-center justify-between pt-1">
                    <label className="group flex cursor-pointer items-center gap-2.5 text-xs text-neutral-500">
                      <input
                        type="checkbox"
                        className="
                          h-4 w-4
                          cursor-pointer
                          rounded
                          border-neutral-300 dark:border-white/10
                          bg-white/5
                          accent-indigo-650
                        "
                      />
                      <span className="transition group-hover:text-neutral-700 dark:group-hover:text-neutral-300">
                        Remember me
                      </span>
                    </label>

                    <button
                      type="button"
                      className="
                        text-xs font-semibold
                        text-indigo-600 dark:text-indigo-300
                        transition-colors
                        hover:text-indigo-500 dark:hover:text-indigo-200
                      "
                    >
                      Forgot password?
                    </button>
                  </div>

                  {/* CTA */}
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={loading}
                    className="
                      group relative mt-2 h-[52px] w-full
                      overflow-hidden rounded-xl
                      bg-gradient-to-r
                      from-indigo-600
                      via-violet-600
                      to-purple-650
                      font-bold
                      shadow-md shadow-indigo-650/15
                      transition-all duration-300
                      hover:-translate-y-[1px]
                      hover:shadow-lg hover:shadow-indigo-600/25
                    "
                  >
                    <span className="relative z-10">Sign in</span>
                    {/* Button shine */}
                    <span
                      className="
                        absolute inset-0
                        -translate-x-full
                        bg-gradient-to-r
                        from-transparent
                        via-white/10
                        to-transparent
                        transition-transform
                        duration-700
                        group-hover:translate-x-full
                      "
                    />
                  </Button>
                </form>

                {/* Trust divider */}
                <div className="my-7 flex items-center gap-4">
                  <div className="h-px flex-1 bg-neutral-200 dark:bg-white/[0.07]" />
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400 dark:text-neutral-600">
                    Secure access
                  </span>
                  <div className="h-px flex-1 bg-neutral-200 dark:bg-white/[0.07]" />
                </div>

                {/* Security */}
                <div className="flex items-center justify-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-600">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                  <span>256-bit encrypted connection</span>
                </div>
              </div>
            </div>

            {/* Bottom trust indicators */}
            <div className="mt-6 flex items-center justify-center gap-5 text-[10px] text-neutral-500 dark:text-neutral-600">
              <div className="flex items-center gap-1.5">
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                Secure
              </div>
              <span className="h-3 w-px bg-neutral-300 dark:bg-white/10" />
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Systems operational
              </div>
              <span className="h-3 w-px bg-neutral-300 dark:bg-white/10" />
              <span>Privacy first</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
