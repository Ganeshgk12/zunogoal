import { useToast } from "@/hooks/use-toast";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function Toaster() {
  const { toasts } = useToast();
  const shown = useRef(new Set<string>());
  useEffect(() => {
    const active = new Set(toasts.map(item => item.id));
    for (const id of shown.current) {
      if (!active.has(id)) {
        toast.dismiss(`legacy-${id}`);
        shown.current.delete(id);
      }
    }
    for (const item of toasts) {
      const id = `legacy-${item.id}`;
      if (item.open === false) {
        toast.dismiss(id);
        continue;
      }
      if (shown.current.has(item.id)) continue;
      shown.current.add(item.id);
      const notify = item.variant === 'destructive' ? toast.error : toast;
      notify(item.title, {
        id,
        description: item.description,
        duration: item.duration,
        onDismiss: () => item.onOpenChange?.(false),
        onAutoClose: () => item.onOpenChange?.(false),
        action: item.action ? (
          <Button size="sm" className="island-action" onClick={event => {
            item.action?.props.onClick?.(event);
            toast.dismiss(id);
            item.onOpenChange?.(false);
          }}>{item.action.props.children}</Button>
        ) : undefined,
      });
    }
  }, [toasts]);
  return null;
}
