import { Bell, CircleCheck, CircleAlert, Info, LoaderCircle } from "lucide-react";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="top-center"
      offset="max(8px, env(safe-area-inset-top))"
      mobileOffset="max(8px, env(safe-area-inset-top))"
      visibleToasts={1}
      closeButton
      duration={4000}
      className="dynamic-island-toaster"
      icons={{
        success: <CircleCheck className="island-success" />,
        error: <CircleAlert className="island-error" />,
        warning: <CircleAlert className="island-warning" />,
        info: <Info />,
        loading: <LoaderCircle className="animate-spin" />,
      }}
      toastOptions={{
        unstyled: true,
        icon: <Bell />,
        classNames: {
          toast: "dynamic-island",
          title: "island-title",
          description: "island-description",
          actionButton: "island-action",
          cancelButton: "island-action",
          closeButton: "island-close",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
