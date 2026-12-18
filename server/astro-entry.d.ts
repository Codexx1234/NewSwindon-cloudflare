declare module "../dist/astro/server/entry.mjs" {
  const entry: {
    fetch: (
      request: Request,
      env: unknown,
      ctx: unknown
    ) => Promise<Response>;
  };
  export default entry;
}
