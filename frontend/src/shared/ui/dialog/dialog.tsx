import { type ReactNode, useEffect, useRef } from "react";

import { ActionButton } from "../action";
import { Description, Footer, Heading, Modal, Panel, Title } from "./styles";

interface IProps {
  open: boolean;
  title: string;
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
  description?: string;
  size?: "md" | "lg";
}

export function Dialog(props: IProps) {
  const {
    open,
    title,
    closeLabel = "Закрыть",
    onClose,
    children,
    actions,
    description,
    size = "md",
  } = props;
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <Modal
      ref={ref}
      $size={size}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <Panel>
        <Heading>
          <Title>{title}</Title>
          {description && <Description>{description}</Description>}
        </Heading>
        {children}
        <Footer>
          {actions ?? (
            <ActionButton variant="secondary" onClick={onClose}>
              {closeLabel}
            </ActionButton>
          )}
        </Footer>
      </Panel>
    </Modal>
  );
}
