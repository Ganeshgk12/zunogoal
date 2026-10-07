import { CircleCheck, CircleAlert, Info, LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  useEffect(() => {
    const update = () => {
      const front = document.querySelector('[data-sonner-toast][data-front="true"][data-mounted="true"]:not([data-removed="true"])');
      const clearance = front ? Math.max(0, front.getBoundingClientRect().height + 16 - 44) : 0;
      document.documentElement.style.setProperty('--island-clearance', `${clearance}px`);
    };
    const observer = new MutationObserver(update);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-mounted', 'data-removed', 'data-front', 'data-expanded'] });
    window.addEventListener('resize', update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      document.documentElement.style.removeProperty('--island-clearance');
    };
  }, []);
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
