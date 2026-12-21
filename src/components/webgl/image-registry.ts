export type TrackedImage = {
  id: number;
  el: HTMLImageElement;
  src: string;
  hover: { value: number };
  pointer: { x: number; y: number };
};

type Listener = () => void;

let nextId = 0;
let images: TrackedImage[] = [];
const listeners = new Set<Listener>();

const emit = () => listeners.forEach((listener) => listener());

export const imageRegistry = {
  register(el: HTMLImageElement, src: string): TrackedImage {
    const entry: TrackedImage = { id: nextId++, el, src, hover: { value: 0 }, pointer: { x: 0.5, y: 0.5 } };
    images = [...images, entry];
    emit();
    return entry;
  },
  unregister(entry: TrackedImage) {
    images = images.filter((image) => image !== entry);
    emit();
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => images,
  getServerSnapshot: (): TrackedImage[] => [],
};
