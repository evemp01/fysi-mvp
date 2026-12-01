import { UserPlusIcon } from "@phosphor-icons/react";
import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { AddPatientDialog } from "./AddPatientDialog";

/** "Lägg till patient" button with its dialog. */
export function AddPatientButton(props: Omit<ComponentProps<typeof Button>, "onClick" | "children">) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="default" {...props} onClick={() => setOpen(true)}>
        <UserPlusIcon className="size-4.5" />
        Lägg till patient
      </Button>
      {open && <AddPatientDialog onClose={() => setOpen(false)} />}
    </>
  );
}
