export type RuntimeEnv = Partial<Env> & Record<string, string | undefined>;

export function getRuntimeEnv(locals: App.Locals): RuntimeEnv {
  return {
    ...(process.env as Record<string, string | undefined>),
    ...(locals.runtime?.env ?? {})
  };
}
