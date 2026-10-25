import { type ReactNode, useEffect, useRef } from "react";

import { ActionButton } from "../action";
import { Footer, Modal, Panel, Title } from "./styles";

interface IProps {
  open: boolean;
  title: string;
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
}

export function Dialog(props: IProps) {
  const { open, title, closeLabel = "Закрыть", onClose, children } = props;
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
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <Panel>
        <Title>{title}</Title>
        {children}
        <Footer>
          <ActionButton variant="secondary" onClick={onClose}>
            {closeLabel}
          </ActionButton>
        </Footer>
      </Panel>
    </Modal>
  );
}
