/**
 * Renders the approved document version next to a consent label.
 * When the version is not decided yet, says so plainly instead of showing a
 * made-up number: the backend rejects any guessed version (D-017).
 */
export function ConsentVersionSuffix({
  version,
}: {
  version: string | null;
}) {
  if (!version) {
    return (
      <span className="text-muted-foreground"> (versi belum ditetapkan)</span>
    );
  }
  return (
    <>
      {" "}
      versi <span className="tabular-nums">{version}</span>
    </>
  );
}