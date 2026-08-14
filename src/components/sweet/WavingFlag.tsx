/**
 * Independence Day waving tricolour flag.
 * Pure CSS cloth-style wave animation (no external library).
 */
export default function WavingFlag() {
  return (
    <div className="sweet-flag-wrap pointer-events-none select-none" aria-hidden="true">
      <div className="sweet-flag-pole" />
      <div className="sweet-flag">
        <div className="sweet-flag-cloth">
          <div className="sweet-flag-band sweet-flag-saffron" />
          <div className="sweet-flag-band sweet-flag-white">
            <div className="sweet-flag-chakra" />
          </div>
          <div className="sweet-flag-band sweet-flag-green" />
          <div className="sweet-flag-shade" />
        </div>
      </div>
    </div>
  );
}
