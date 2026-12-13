export interface StreamingBrandTheme {
  bg: string;
  border: string;
  text: string;
  subText: string;
}

const DEFAULT_THEME: StreamingBrandTheme = {
  bg: "#262626",
  border: "#343434",
  text: "#f4f4f5",
  subText: "#d4d4d8",
};

/**
 * Flat, high-contrast brand colors for legal anime streaming platforms.
 * No glow/shadow effects — clean matte fills matching each platform's identity.
 */
export function getStreamingBrandTheme(platformName: string): StreamingBrandTheme {
  const name = String(platformName || "").trim().toLowerCase();

  if (name.includes("netflix")) {
    return {
      bg: "#E50914",
      border: "#C40812",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.86)",
    };
  }

  if (name.includes("bilibili")) {
    return {
      bg: "#00A1D6",
      border: "#0088B5",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.88)",
    };
  }

  if (name.includes("crunchyroll")) {
    return {
      bg: "#F47521",
      border: "#D86214",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.88)",
    };
  }

  if (name.includes("muse")) {
    return {
      bg: "#F5B800",
      border: "#D9A300",
      text: "#141414",
      subText: "rgba(20, 20, 20, 0.78)",
    };
  }

  if (name.includes("ani-one") || name.includes("anione")) {
    return {
      bg: "#E6006E",
      border: "#C2005D",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.86)",
    };
  }

  if (name.includes("iqiyi") || name.includes("iq.com")) {
    return {
      bg: "#00B831",
      border: "#009929",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.88)",
    };
  }

  if (name.includes("disney")) {
    return {
      bg: "#113CCF",
      border: "#0D2FA6",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.86)",
    };
  }

  if (name.includes("prime") || name.includes("amazon")) {
    return {
      bg: "#00A8E1",
      border: "#008DBE",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.88)",
    };
  }

  if (name.includes("youtube")) {
    return {
      bg: "#FF0000",
      border: "#CC0000",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.88)",
    };
  }

  if (name.includes("hidive")) {
    return {
      bg: "#00BAFF",
      border: "#009AD4",
      text: "#0B1218",
      subText: "rgba(11, 18, 24, 0.78)",
    };
  }

  if (name.includes("trueid")) {
    return {
      bg: "#D90429",
      border: "#B50322",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.86)",
    };
  }

  if (name.includes("viu")) {
    return {
      bg: "#FFBF00",
      border: "#DCA500",
      text: "#141414",
      subText: "rgba(20, 20, 20, 0.78)",
    };
  }

  if (name.includes("wetv")) {
    return {
      bg: "#FF6B00",
      border: "#DB5C00",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.88)",
    };
  }

  if (name.includes("hulu")) {
    return {
      bg: "#1CE783",
      border: "#15C46E",
      text: "#0B1218",
      subText: "rgba(11, 18, 24, 0.78)",
    };
  }

  if (name === "max" || name.includes("hbo max")) {
    return {
      bg: "#002BE7",
      border: "#0022B8",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.86)",
    };
  }

  if (name.includes("apple tv")) {
    return {
      bg: "#2C2C2E",
      border: "#3E3E42",
      text: "#FFFFFF",
      subText: "rgba(255, 255, 255, 0.82)",
    };
  }

  return DEFAULT_THEME;
}
