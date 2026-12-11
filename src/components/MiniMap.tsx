import React from 'react';
import {
  MINIMAP_GEOMETRY,
  MINIMAP_VIEWBOX_SIZE,
  getMiniMapNPCPins,
  getMiniMapPlayerArrowDeg,
  getMiniMapQuestTargetId,
  worldToMiniMap,
} from '../game/minimapLogic';
import { COLLECTIBLE_ITEMS } from '../game/collectiblesLogic';
import type { QuestProgressState } from '../game/questLogic';

interface MiniMapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  questState: QuestProgressState;
  collectedIds: ReadonlySet<string>;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  playerX,
  playerZ,
  playerYaw,
  questState,
  collectedIds,
}) => {
  const playerPt = worldToMiniMap(playerX, playerZ);
  const arrowDeg = getMiniMapPlayerArrowDeg(playerYaw);
  const npcPins = getMiniMapNPCPins(questState);
  const targetId = getMiniMapQuestTargetId(questState);
  const targetPin = npcPins.find((p) => p.isQuestTarget) ?? null;

  const g = MINIMAP_GEOMETRY;
  const vb = MINIMAP_VIEWBOX_SIZE;

  return (
    <div
      data-testid="comic-minimap"
      data-minimap-player={`${Math.round(playerX)},${Math.round(playerZ)}`}
      data-minimap-target={targetId ?? 'none'}
      className="comic-panel w-[150px] overflow-hidden rounded-xl text-[#1d222b] sm:w-[174px]"
    >
      {/* Header Strip */}
      <div className="flex items-center justify-between border-b-2 border-[#1d222b]/15 px-2.5 py-1">
        <span className="text-[10px] font-black tracking-widest text-[#1d222b]">
          TOWN MAP
        </span>
        <span
          className="text-[10px] font-black tracking-wider text-[#d94e43]"
          aria-label="North is up"
        >
          N▲
        </span>
      </div>

      {/* Illustrated Cel-Shaded Top-Down 4-Zone Map SVG */}
      <svg
        viewBox={`0 0 ${vb} ${vb}`}
        className="block h-[142px] w-full bg-[#1f8ac0] sm:h-[164px]"
        role="img"
        aria-label={`Mini-map of Shiokaze Hills showing player position and ${
          targetPin ? `quest marker at ${targetPin.name}` : 'all four zones'
        }`}
      >
        {/* Cel-shaded ocean bands */}
        <rect x="0" y="0" width={vb} height={vb} fill="#1f8ac0" />
        <path
          d="M0 14 Q40 8 80 14 T160 14 L160 28 Q120 22 80 28 T0 28 Z"
          fill="#57b8df"
          opacity="0.55"
        />
        <path
          d="M0 38 Q45 32 90 38 T160 38 L160 54 Q115 48 70 54 T0 54 Z"
          fill="#1975a8"
          opacity="0.45"
        />
        <line x1="14" y1="18" x2="26" y2="18" stroke="#fffdf8" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="120" y1="12" x2="136" y2="12" stroke="#fffdf8" strokeWidth="1.4" strokeLinecap="round" />

        {/* Sage hillside greenery flanking Zone A & South Cove */}
        <rect
          x="10"
          y={g.promenade.y + g.promenade.height - 1}
          width={vb - 20}
          height={vb - (g.promenade.y + g.promenade.height)}
          fill="#86be95"
          stroke="#1d222b"
          strokeWidth="1.4"
        />

        {/* Zone C: Sandy Beaches (North Tidepool & East Crescent Beach) + Surf Foam */}
        <rect
          x={g.northBeach.x - 2}
          y={g.northBeach.y - 2}
          width={g.northBeach.width + 4}
          height={g.northBeach.height + 4}
          rx="2"
          fill="#fffdf8"
          opacity="0.7"
        />
        <rect
          x={g.eastBeach.x - 2}
          y={g.eastBeach.y - 2}
          width={g.eastBeach.width + 4}
          height={g.eastBeach.height + 4}
          rx="2"
          fill="#fffdf8"
          opacity="0.7"
        />
        <rect
          x={g.northBeach.x}
          y={g.northBeach.y}
          width={g.northBeach.width}
          height={g.northBeach.height}
          fill="#edd9b4"
          stroke="#1d222b"
          strokeWidth="1.2"
        />
        <rect
          x={g.eastBeach.x}
          y={g.eastBeach.y}
          width={g.eastBeach.width}
          height={g.eastBeach.height}
          fill="#edd9b4"
          stroke="#1d222b"
          strokeWidth="1.3"
        />

        {/* Uncollected Seashells & Glass Floats on Sandy Beaches */}
        {COLLECTIBLE_ITEMS.filter((item) => !collectedIds.has(item.id)).map((item) => {
          const pt = worldToMiniMap(item.x, item.z);
          return (
            <circle
              key={item.id}
              cx={pt.x}
              cy={pt.y}
              r="1.9"
              fill={item.kind === 'shell' ? '#f28482' : '#4cc4cf'}
              stroke="#1d222b"
              strokeWidth="0.75"
            />
          );
        })}

        {/* Wooden Harbor Pier & Boats */}
        <rect
          x={g.pier.x}
          y={g.pier.y}
          width={g.pier.width}
          height={g.pier.height + 1}
          fill="#b57e50"
          stroke="#1d222b"
          strokeWidth="1.2"
        />
        {g.boats.map((b, idx) => (
          <rect
            key={idx}
            x={b.x}
            y={b.y}
            width={b.width}
            height={b.height}
            rx="1.5"
            fill={idx === 0 ? '#fffdf8' : '#d94e43'}
            stroke="#1d222b"
            strokeWidth="1.1"
          />
        ))}

        {/* Zone D Sunset Lighthouse Point + Zone B Coastal Promenade */}
        <rect
          x={g.lighthousePoint.x}
          y={g.lighthousePoint.y}
          width={g.lighthousePoint.width}
          height={g.lighthousePoint.height}
          fill="#e7e1d4"
          stroke="#1d222b"
          strokeWidth="1.5"
        />
        <rect
          x={g.promenade.x}
          y={g.promenade.y}
          width={g.promenade.width}
          height={g.promenade.height}
          fill="#ece7db"
          stroke="#1d222b"
          strokeWidth="1.6"
        />

        {/* East Beach Wooden Stairway */}
        <rect
          x={g.beachStairs.x}
          y={g.beachStairs.y}
          width={g.beachStairs.width}
          height={g.beachStairs.height}
          fill="#c48a5a"
          stroke="#1d222b"
          strokeWidth="1.1"
        />

        {/* Shiokaze Lighthouse Beacon Marker */}
        <circle
          cx={g.lighthouseTower.x}
          cy={g.lighthouseTower.y}
          r={questState.main === 'completed' ? 5.2 : 4.2}
          fill={questState.main === 'completed' ? '#f2b84b' : '#d94e43'}
          stroke="#1d222b"
          strokeWidth="1.3"
        />
        <circle cx={g.lighthouseTower.x} cy={g.lighthouseTower.y} r="1.7" fill="#fffdf8" />

        {/* Secret Bamboo Alley & Shrine (Revealed once discovered!) */}
        {questState.secretFound && (
          <g>
            <rect
              x={g.secretAlley.x}
              y={g.secretAlley.y}
              width={g.secretAlley.width}
              height={g.secretAlley.height}
              rx="1.5"
              fill="#65a86b"
              stroke="#1d222b"
              strokeWidth="1.2"
            />
            <rect
              x={g.secretShrine.x - 3}
              y={g.secretShrine.y - 3}
              width="6"
              height="6"
              transform={`rotate(45 ${g.secretShrine.x} ${g.secretShrine.y})`}
              fill="#d94e43"
              stroke="#1d222b"
              strokeWidth="1.1"
            />
          </g>
        )}

        {/* Zone A Sidewalks */}
        <rect
          x={g.sidewalks.x}
          y={g.sidewalks.y}
          width={g.sidewalks.width}
          height={g.sidewalks.height}
          fill="#e4dfd3"
          stroke="#1d222b"
          strokeWidth="1.3"
        />

        {/* Sloped Asphalt Main Street */}
        <rect
          x={g.road.x}
          y={g.road.y}
          width={g.road.width}
          height={g.road.height}
          fill="#4a525d"
          stroke="#1d222b"
          strokeWidth="1.1"
        />
        <line
          x1={g.road.x + g.road.width * 0.5}
          y1={g.road.y + 3}
          x2={g.road.x + g.road.width * 0.5}
          y2={g.road.y + g.road.height - 3}
          stroke="#fffdf8"
          strokeWidth="1"
          strokeDasharray="2.5 2.5"
        />
        <line
          x1={g.crosswalk.x}
          y1={g.crosswalk.y + g.crosswalk.height * 0.5}
          x2={g.crosswalk.x + g.crosswalk.width}
          y2={g.crosswalk.y + g.crosswalk.height * 0.5}
          stroke="#fffdf8"
          strokeWidth="2.1"
          strokeDasharray="1.5 1.3"
        />

        {/* Postbox highlight when Aoi's postcard quest asks you to mail it */}
        {questState.postcards === 'go_postbox' && (
          <circle
            cx={g.postbox.x}
            cy={g.postbox.y}
            r="5"
            fill="#d94e43"
            fillOpacity="0.4"
            stroke="#d94e43"
            strokeWidth="1.2"
          />
        )}

        {/* Zone A Houses & Storefronts */}
        {g.buildings.map((b, idx) => (
          <rect
            key={idx}
            x={b.x}
            y={b.y}
            width={b.width}
            height={b.height}
            rx="1"
            fill={
              b.accent === 'gold'
                ? '#f2b84b'
                : b.accent === 'warm'
                  ? '#d97c65'
                  : '#5c7c89'
            }
            stroke="#1d222b"
            strokeWidth="1.2"
          />
        ))}

        {/* Zone B Harbor Cafe & Counter */}
        <rect
          x={g.harborCafe.x}
          y={g.harborCafe.y}
          width={g.harborCafe.width}
          height={g.harborCafe.height}
          rx="1"
          fill="#5c7c89"
          stroke="#1d222b"
          strokeWidth="1.3"
        />
        <rect
          x={g.harborCounter.x}
          y={g.harborCounter.y}
          width={g.harborCounter.width}
          height={g.harborCounter.height}
          fill="#f2b84b"
          stroke="#1d222b"
          strokeWidth="1"
        />

        {/* Pedestrian Overpass Bridge & Stairs */}
        <rect
          x={g.overpassStairWest.x}
          y={g.overpassStairWest.y}
          width={g.overpassStairWest.width}
          height={g.overpassStairWest.height}
          fill="#d6d0c2"
          stroke="#1d222b"
          strokeWidth="1"
        />
        <rect
          x={g.overpassStairEast.x}
          y={g.overpassStairEast.y}
          width={g.overpassStairEast.width}
          height={g.overpassStairEast.height}
          fill="#d6d0c2"
          stroke="#1d222b"
          strokeWidth="1"
        />
        <rect
          x={g.overpassDeck.x}
          y={g.overpassDeck.y}
          width={g.overpassDeck.width}
          height={g.overpassDeck.height}
          fill="#7fd1d8"
          stroke="#1d222b"
          strokeWidth="1.2"
        />

        {/* Non-Target NPC Pins */}
        {npcPins
          .filter((pin) => !pin.isQuestTarget)
          .map((pin) => (
            <g key={pin.id} transform={`translate(${pin.x}, ${pin.y})`}>
              {pin.isSideTarget && (
                <circle
                  r="7.2"
                  fill="#7fd1d8"
                  fillOpacity="0.4"
                  stroke="#1f8ac0"
                  strokeWidth="1.2"
                />
              )}
              <circle
                r="4.7"
                fill="#fffdf8"
                stroke="#1d222b"
                strokeWidth="1.4"
              />
              <text
                y="2.1"
                textAnchor="middle"
                fontSize="6"
                fontWeight="900"
                fill="#1d222b"
              >
                {pin.initial}
              </text>
            </g>
          ))}

        {/* Active Main Quest Target NPC Beacon */}
        {targetPin && (
          <g
            transform={`translate(${targetPin.x}, ${targetPin.y})`}
            aria-label={`Quest target ${targetPin.name}`}
          >
            <circle
              r="8.5"
              fill="#f2b84b"
              fillOpacity="0.35"
              stroke="#d94e43"
              strokeWidth="1.4"
              strokeDasharray="2.2 1.8"
            />
            <polygon
              points="0,-6.5 1.9,-2.1 6.5,-1.7 3.0,1.4 4.1,6.1 0,3.6 -4.1,6.1 -3.0,1.4 -6.5,-1.7 -1.9,-2.1"
              fill="#f2b84b"
              stroke="#1d222b"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Player Directional Arrow & Sight Cone */}
        <g transform={`translate(${playerPt.x}, ${playerPt.y}) rotate(${arrowDeg})`}>
          <polygon points="0,-14 -6,-2 6,-2" fill="#d94e43" opacity="0.24" />
          <polygon
            points="0,-6.8 4.8,4.8 0,2.2 -4.8,4.8"
            fill="#d94e43"
            stroke="#1d222b"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
      </svg>

      {/* Compact Comic Legend Footer */}
      <div className="flex items-center justify-between border-t-2 border-[#1d222b]/15 bg-[#fffdf8] px-2 py-1 text-[9px] font-black tracking-wide text-[#1d222b]">
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <span className="text-[#d94e43]" aria-hidden="true">▲</span>
          YOU
        </span>
        <span className="inline-flex items-center gap-1 truncate whitespace-nowrap text-[#3f5763]">
          <span className="text-[#e09d1f]" aria-hidden="true">★</span>
          {targetPin ? (targetPin.id === 'sato' ? 'SATO' : targetPin.id === 'taro' ? 'TARO' : targetPin.name) : 'FREE ROAM'}
        </span>
      </div>
    </div>
  );
};
