const PREFIX = "[MIRROR]";

export const log = {
  info: (msg: string, data?: unknown) => {
    console.log(
      `${PREFIX} ${msg}`,
      data ? JSON.stringify(data).slice(0, 500) : "",
    );
  },
  warn: (msg: string, data?: unknown) => {
    console.warn(
      `${PREFIX} ⚠ ${msg}`,
      data ? JSON.stringify(data).slice(0, 500) : "",
    );
  },
  error: (msg: string, err?: unknown) => {
    const detail =
      err instanceof Error
        ? `${err.message}\n${err.stack?.split("\n").slice(0, 3).join("\n")}`
        : String(err || "");
    console.error(`${PREFIX} ✗ ${msg}`, detail ? `\n${detail}` : "");
  },
};
