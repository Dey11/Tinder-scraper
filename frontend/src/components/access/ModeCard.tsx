import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

type ModeCardProps = {
  title: string;
  description: string;
  detail: string;
  action: string;
  icon: LucideIcon;
  disabled?: boolean;
  onSelect?: () => void;
};

export function ModeCard({
  title,
  description,
  detail,
  action,
  icon: Icon,
  disabled,
  onSelect,
}: ModeCardProps) {
  return (
    <Card className="h-full border-white/10 bg-white/[0.045] shadow-none">
      <CardHeader>
        <div className="mb-5 flex size-11 items-center justify-center rounded-xl border border-rose-300/20 bg-rose-300/10 text-rose-200">
          <Icon className="size-5" aria-hidden="true" />
        </div>
        <CardTitle className="text-xl text-white">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        <p className="text-sm leading-6 text-zinc-300">{description}</p>
        <p className="mt-4 text-xs leading-5 text-zinc-500">{detail}</p>
        <Button
          className="mt-8 w-full"
          variant={disabled ? "secondary" : "default"}
          disabled={disabled}
          onClick={onSelect}
        >
          {action}
        </Button>
      </CardContent>
    </Card>
  );
}
