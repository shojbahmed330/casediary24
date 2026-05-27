import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function MemberAvatar({
  name,
  url,
  size = 40,
  online,
}: {
  name: string;
  url?: string | null;
  size?: number;
  online?: boolean;
}) {
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
  return (
    <div className="relative inline-block" style={{ width: size, height: size }}>
      <Avatar style={{ width: size, height: size }}>
        {url ? <AvatarImage src={url} alt={name} /> : null}
        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
          {initials || "U"}
        </AvatarFallback>
      </Avatar>
      {online && (
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-background" />
      )}
    </div>
  );
}