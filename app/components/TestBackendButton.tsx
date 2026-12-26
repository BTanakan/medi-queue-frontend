"use client";

import { useEffect, useRef, useState } from "react";
import { isSuperAdmin } from "@/src/lib/roles";

async function loadUser(showDetails: boolean) {
  try {
    const response = await fetch("/api/me", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) {
      return {
        clinicPath: "",
        message: `Failed to load user (${response.status}): ${data?.error ?? "Unknown error"}`,
      };
    }
    return {
      clinicPath: !data?.authenticated
        ? ""
        : isSuperAdmin(data.user?.role_id)
          ? "/admin/clinics"
          : data.canManageClinics
            ? "/clinics"
            : "",
      message: showDetails ? JSON.stringify(data, null, 2) : "",
    };
  } catch {
    return { clinicPath: "", message: "Failed to connect to backend" };
  }
}

export default function TestBackendButton() {
  const [result, setResult] = useState({ clinicPath: "", message: "" });

  const [pending, setPending] = useState(true);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    loadUser(false).then((message) => {
      setResult(message);
      setPending(false);
    });
  }, []);

  const testBackend = async () => {
    setPending(true);
    setResult(await loadUser(true));
    setPending(false);
  };

  return (
    <div className="flex flex-col gap-3 max-w-full text-center">
      {result.clinicPath && (
        <a
          href={result.clinicPath}
          className="rounded-lg bg-teal-700 px-5 py-3 text-white font-medium hover:bg-teal-800"
        >
          Clinic Management
        </a>
      )}
      <button
        onClick={testBackend}
        disabled={pending}
        className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
      >
        {pending ? "Loading user..." : "Test Backend API"}
      </button>

      {result.message && (
        <pre className="whitespace-pre-wrap break-all text-left text-gray-700">
          {result.message}
        </pre>
      )}
    </div>
  );
}
