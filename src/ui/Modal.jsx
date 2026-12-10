import {
  cloneElement,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { HiXMark } from "react-icons/hi2";
import styled, { keyframes } from "styled-components";
import { useOutsideClick } from "../hooks/useOutsideClick";

// Long enough to read as a movement, short enough not to wait for it.
const ANIMATION_MS = 180;

const fadeIn = keyframes`
  from { opacity: 0 }
  to { opacity: 1 }
`;

const fadeOut = keyframes`
  from { opacity: 1 }
  to { opacity: 0 }
`;

const popIn = keyframes`
  from { opacity: 0; transform: translate(-50%, -50%) scale(0.96) }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1) }
`;

const popOut = keyframes`
  from { opacity: 1; transform: translate(-50%, -50%) scale(1) }
  to { opacity: 0; transform: translate(-50%, -50%) scale(0.96) }
`;

const StyledModal = styled.div`
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: var(--color-grey-0);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-lg);
  padding: 3.2rem 4rem;
  animation: ${(props) => (props.$closing ? popOut : popIn)} ${ANIMATION_MS}ms
    cubic-bezier(0.16, 1, 0.3, 1) forwards;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100vh;
  background-color: var(--backdrop-color);
  backdrop-filter: blur(4px);
  z-index: 1000;
  animation: ${(props) => (props.$closing ? fadeOut : fadeIn)} ${ANIMATION_MS}ms
    ease-out forwards;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Button = styled.button`
  background: none;
  border: none;
  padding: 0.4rem;
  border-radius: var(--border-radius-sm);
  transform: translateX(0.8rem);
  transition: all 0.2s;
  position: absolute;
  top: 1.2rem;
  right: 1.9rem;

  &:hover {
    background-color: var(--color-grey-100);
  }

  & svg {
    width: 2.4rem;
    height: 2.4rem;
    color: var(--color-grey-500);
  }
`;
const ModalContext = createContext();

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function Modal({ children }) {
  const [openName, setOpenName] = useState("");
  const close = useCallback(() => setOpenName(""), []);
  const open = setOpenName;

  return (
    <ModalContext.Provider value={{ openName, close, open }}>
      {children}
    </ModalContext.Provider>
  );
}

function Open({ children, opens: opensWindowName }) {
  const { open } = useContext(ModalContext);
  return cloneElement(children, { onClick: () => open(opensWindowName) });
}

function Window({ children, name }) {
  const { openName, close } = useContext(ModalContext);
  const [isClosing, setIsClosing] = useState(false);

  // Closing plays out first, then the modal is removed. With reduced motion
  // there is nothing to watch, so it goes straight away.
  const requestClose = useCallback(() => {
    if (prefersReducedMotion()) {
      close();
      return;
    }
    setIsClosing(true);
  }, [close]);

  useEffect(
    function () {
      if (!isClosing) return;
      const timer = setTimeout(() => {
        setIsClosing(false);
        close();
      }, ANIMATION_MS);
      return () => clearTimeout(timer);
    },
    [isClosing, close]
  );

  const ref = useOutsideClick(requestClose);

  if (name !== openName) return null;

  return createPortal(
    <Overlay $closing={isClosing}>
      <StyledModal ref={ref} $closing={isClosing}>
        <Button onClick={requestClose}>
          <HiXMark />
        </Button>
        <div>{cloneElement(children, { onCloseModal: requestClose })}</div>
      </StyledModal>
    </Overlay>,
    document.body
  );
}
Modal.Open = Open;
Modal.Window = Window;

export default Modal;
