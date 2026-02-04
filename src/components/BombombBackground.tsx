const LANES = 24;
const BOMBS_PER_LANE = 9;

const BOMB_SIZE = 216;
const GAP = 24;

const DURATION_S = 60;

export function BombombBackground({ bombomb }: { bombomb: string }) {
  const laneHeight = BOMB_SIZE + GAP;

  return (
    <div className="bombomb-bg">
      {Array.from({ length: LANES }).flatMap((_, lane) =>
        Array.from({ length: BOMBS_PER_LANE }).map((__, i) => {
          const total = LANES * BOMBS_PER_LANE;
          const key = lane * BOMBS_PER_LANE + i;

          return (
            <img
              key={key}
              src={bombomb}
              className="bombomb"
              style={{
                top: `${lane * laneHeight}px`,
                animationDuration: `${DURATION_S}s`,
                animationDelay: `${-(DURATION_S / BOMBS_PER_LANE) * i}s`,
              }}
              alt=""
              aria-hidden="true"
            />
          );
        })
      )}
    </div>
  );
}
