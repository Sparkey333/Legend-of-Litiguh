import { connectionProfiles } from "@/content/connections";
import {
  hasGoogleAuth,
  hasGoogleOAuthConfig,
} from "@/lib/google-auth";

export type KeyStatus = {
  env: string;
  label: string;
  setupUrl: string;
  present: boolean;
  required?: boolean;
};

export type ProviderStatus = {
  id: string;
  name: string;
  category: string;
  mode: string;
  summary: string;
  docsUrl: string;
  ready: boolean;
  keys: KeyStatus[];
  manualSteps: string[];
  baseUrl?: string | null;
};

function present(env: string) {
  const v = process.env[env];
  return Boolean(v && String(v).trim());
}

export function getConnectionsStatus(): {
  providers: ProviderStatus[];
  google: {
    oauthConfigured: boolean;
    authenticated: boolean;
    folderId: string;
    prismFolderId: string;
    connectPath: string;
  };
} {
  const providers: ProviderStatus[] = connectionProfiles.map((p) => {
    const keys: KeyStatus[] = p.keys.map((k) => ({
      env: k.env,
      label: k.label,
      setupUrl: k.setupUrl,
      present: present(k.env),
      required: k.required,
    }));

    let ready = false;
    if (p.id === "google-drive") {
      ready = hasGoogleAuth();
    } else if (p.id === "amazon-kdp") {
      ready = present("AMAZON_SOM_ASIN") || present("AMAZON_SOW_ASIN");
    } else if (p.id === "site") {
      ready = present("NEXT_PUBLIC_SITE_URL");
    } else if (p.id === "vercel-ai-gateway") {
      ready = present("AI_GATEWAY_API_KEY") || present("VERCEL_OIDC_TOKEN");
    } else if (p.id === "google-ai") {
      ready =
        present("GOOGLE_GENERATIVE_AI_API_KEY") || present("GOOGLE_API_KEY");
    } else {
      const required = p.keys.filter((k) => k.required);
      ready =
        required.length > 0
          ? required.every((k) => present(k.env))
          : p.keys.some((k) => present(k.env));
    }

    return {
      id: p.id,
      name: p.name,
      category: p.category,
      mode: p.mode,
      summary: p.summary,
      docsUrl: p.docsUrl,
      ready,
      keys,
      manualSteps: p.manualSteps,
      baseUrl: p.baseUrlEnv
        ? process.env[p.baseUrlEnv] || p.defaultBaseUrl || null
        : null,
    };
  });

  return {
    providers,
    google: {
      oauthConfigured: hasGoogleOAuthConfig(),
      authenticated: hasGoogleAuth(),
      folderId: process.env.GOOGLE_DRIVE_FOLDER_ID || "",
      prismFolderId: process.env.GOOGLE_DRIVE_PRISM_FOLDER_ID || "",
      connectPath: "/api/connections/google/start",
    },
  };
}
