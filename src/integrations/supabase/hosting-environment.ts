type HostedRequest = Request & {
  runtime?: { cloudflare?: { env?: Record<string, unknown> } };
};

// Pure lookup; reads neither process globals nor secrets on module import.
export function readHostingVariable(
  request: HostedRequest | undefined,
  environment: Readonly<Record<string, string | undefined>>,
  name: string,
): string | undefined {
  const binding = request?.runtime?.cloudflare?.env?.[name];
  return typeof binding === 'string' && binding.length > 0 ? binding : environment[name];
}