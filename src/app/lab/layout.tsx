export default function LabLayout({ children, modal }: LayoutProps<"/lab">) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
