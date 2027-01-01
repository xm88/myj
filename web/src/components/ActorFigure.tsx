/** 平面角色：同一套参数画在地图、对话和战斗里。 */

import { rankLabel, shadeColor, type Face, type Look } from '../game/look'

export function ActorFigure({
  look,
  facing = 'down',
  step = false,
  pip = false,
  className,
}: {
  look: Look
  facing?: Face
  step?: boolean
  pip?: boolean
  className?: string
}) {
  const shade = shadeColor(look.coat, -42)
  const back = facing === 'up'
  const side = facing === 'left' || facing === 'right'
  const eyes = facing !== 'up' && look.hat !== 'helm'
  const cut = look.cut || 'robe'
  const pose = side && look.body === 'human' ? 'translate(34 0) scale(0.9 1) translate(-30 0)' : undefined
  const bulk = look.bulk === 'wide' ? 'translate(32 0) scale(1.16 1) translate(-32 0)' : look.bulk === 'slim' ? 'translate(32 0) scale(0.86 1) translate(-32 0)' : undefined
  const pipText = pip ? rankLabel(look.rank) : ''
  const ink = '#2a1810'
  return (

  <span className={[className, 'actor', [[(step ? 'step' : ''), (!step ? 'idle' : ''), (look.rank !== 'normal' ? ('rank-' + look.rank) : ''), (true ? ('face-' + facing) : ''), (side ? 'side' : ''), (back ? 'back' : '')].filter(Boolean).join(' ')].filter(Boolean).join(' ')].filter(Boolean).join(' ')} data-body={look.body} data-hat={look.hat} data-tool={look.tool} data-cut={cut} data-prop={look.prop} data-face={facing} aria-hidden="true">
    <span className={['flip', [(facing === 'left' ? 'left' : '')].filter(Boolean).join(' ')].filter(Boolean).join(' ')}>
      <svg className="fig" viewBox="0 0 64 80">
        <ellipse cx="32" cy="75" rx="16" ry="3.6" fill="#1c140c" opacity="0.4" />
        {look.rank === 'elite' ? (<ellipse cx="32" cy="73" rx="18" ry="5.2" fill="rgba(231,180,35,0.28)" stroke="#e7b423" strokeWidth="3.4" />) : null}
        {look.rank === 'boss' ? (<ellipse cx="32" cy="73" rx="20" ry="5.6" fill="rgba(141,46,36,0.35)" stroke="#e7c56a" strokeWidth="3.6" />) : null}
        {look.rank === 'world' ? (<ellipse cx="32" cy="73" rx="20" ry="5.4" fill="rgba(126,176,212,0.28)" stroke="#7eb0d4" strokeWidth="3.4" />) : null}
        {look.rank === 'boss' ? (<polygon points="32,0 40,11 32,8 24,11" fill="#e7c56a" />) : null}

        {look.body === 'human' ? (<g>
          <g transform={pose}>
          {look.cape ? (<path d="M17 42 Q8 58 15 72 H49 Q56 58 47 42 Z" fill={back ? look.coat : shade} stroke={ink} strokeWidth="1.2" />) : null}
          <g transform={bulk}>
            <g className="legs">
              <rect className="leg-a" x={side ? 27 : 23.5} y="61" width="5.2" height={cut === 'long' ? 7 : 9} rx="2" fill={shade} stroke={ink} strokeWidth="0.6" />
              <rect className="leg-b" x={side ? 33.5 : 35.2} y="61" width="5.2" height={cut === 'long' ? 7 : 9} rx="2" fill={shade} stroke={ink} strokeWidth="0.6" />
              <ellipse className="leg-a" cx={side ? 29.6 : 26.2} cy="71.2" rx="5.4" ry="2.5" fill="#3a2418" stroke={ink} strokeWidth="0.8" />
              <ellipse className="leg-b" cx={side ? 36.2 : 37.8} cy="71.2" rx="5.4" ry="2.5" fill="#3a2418" stroke={ink} strokeWidth="0.8" />
            </g>
            <g className="torso">
              {cut === 'long' ? (<path d="M20 41 Q15 48 16 70 Q24 76 32 76 Q40 76 48 70 Q49 48 44 41 Q36 48 32 48 Q28 48 20 41 Z" fill={look.coat} stroke={ink} strokeWidth="1.3" />) : null}
              {cut === 'coat' ? (<path d="M20 41 Q16 48 17 68 Q24 73 32 73 Q40 73 47 68 Q48 48 44 41 Q36 47 32 47 Q28 47 20 41 Z" fill={look.coat} stroke={ink} strokeWidth="1.3" />) : null}
              {cut === 'tunic' ? (<path d="M22 42 Q18 47 20 60 Q25 66 32 66 Q39 66 44 60 Q46 47 42 42 Q36 47 32 47 Q28 47 22 42 Z" fill={look.coat} stroke={ink} strokeWidth="1.3" />) : null}
              <path d="M21 41 Q16 46 18 62 Q24 69 32 69 Q40 69 46 62 Q48 46 43 41 Q36 48 32 48 Q28 48 21 41 Z" fill={look.coat} stroke={ink} strokeWidth="1.3" />
              {cut === 'coat' && !back ? (<path d="M26 42 L32 52 L38 42" fill="none" stroke={look.trim} strokeWidth="1.6" />) : null}
              {cut === 'long' && !back ? (<path d="M27 44 H37 L35 54 H29 Z" fill={look.trim} />) : null}
              {!back && cut !== 'armor' ? (<path d="M26 45 H38 L36 51 H28 Z" fill={look.trim} />) : null}
              {cut === 'apron' ? (<path d="M24 48 H40 L42 66 H22 Z" fill={look.trim} stroke={ink} strokeWidth="0.8" />) : null}
              {cut === 'apron' ? (<path d="M26 48 V66 M38 48 V66" stroke={shade} strokeWidth="0.7" />) : null}
              {cut === 'vest' ? (<g>
                <path d="M22 43 L26 66 H22 L20 46 Z" fill={shade} stroke={ink} strokeWidth="0.7" />
                <path d="M42 43 L38 66 H42 L44 46 Z" fill={shade} stroke={ink} strokeWidth="0.7" />
                {!back ? (<path d="M28 44 H36 V64 H28 Z" fill={look.trim} />) : null}
              </g>) : null}
              {cut === 'armor' ? (<g>
                <path d="M20 44 H44 L42 58 H22 Z" fill={shade} stroke={ink} strokeWidth="0.9" />
                <rect x="27" y="46" width="10" height="8" rx="1" fill={look.trim} stroke={ink} strokeWidth="0.6" />
                <ellipse cx="18" cy="46" rx="5" ry="3.4" fill={shade} stroke={ink} strokeWidth="0.8" />
                <ellipse cx="46" cy="46" rx="5" ry="3.4" fill={shade} stroke={ink} strokeWidth="0.8" />
              </g>) : null}
              {look.sash ? (<rect x="22" y="51.5" width="20" height="3.4" rx="1.2" fill={look.sash} stroke={ink} strokeWidth="0.7" />) : null}
              {look.prop === 'badge' && !back ? (<circle cx="32" cy="50" r="2.4" fill={look.trim} stroke={ink} strokeWidth="0.6" />) : null}
              {!side ? (<rect className="arm-a" x="13" y="45" width="8.2" height="12" rx="3.2" fill={look.coat} stroke={ink} strokeWidth="1" />) : null}
              <rect className="arm-b" x={side ? 40 : 42.8} y="45" width="8.2" height="12" rx="3.2" fill={look.coat} stroke={ink} strokeWidth="1" />
              {!side ? (<circle cx="17" cy="57.4" r="2.3" fill={look.skin} stroke={ink} strokeWidth="0.6" />) : null}
              <circle cx={side ? 44.2 : 47} cy="57.4" r="2.3" fill={look.skin} stroke={ink} strokeWidth="0.6" />
            </g>
          </g>
          <rect x="29" y="38" width="6" height="5" rx="1.4" fill={look.skin} />
          {look.ears === 'fin' ? (<ellipse cx="18" cy="28" rx="3.2" ry="6" fill={look.trim} stroke={ink} strokeWidth="0.8" />) : null}
          {look.ears === 'fin' ? (<ellipse cx="46" cy="28" rx="3.2" ry="6" fill={look.trim} stroke={ink} strokeWidth="0.8" />) : null}
          {!side && look.hat !== 'hood' && look.hat !== 'helm' ? (<ellipse cx="18.4" cy="27" rx="2.2" ry="3.1" fill={look.skin} stroke={ink} strokeWidth="0.7" />) : null}
          {look.hat !== 'hood' && look.hat !== 'helm' ? (<ellipse cx={side ? 44.8 : 45.6} cy="27" rx="2.2" ry="3.1" fill={look.skin} stroke={ink} strokeWidth="0.7" />) : null}
          <ellipse cx={side ? 34 : 32} cy="26" rx={side ? 12.2 : 14} ry="14" fill={back ? look.hair : look.skin} stroke={ink} strokeWidth="1.4" />
          {side && !back ? (<path d="M44 25 Q49 27 44 30" fill={look.skin} stroke={ink} strokeWidth="0.8" />) : null}
          {!back && look.hairdo !== 'bald' && look.hat !== 'hood' ? (<path d="M19 24 Q22 11 32 11 Q43 11 45 24 Q38 17 32 18 Q26 17 19 24" fill={look.hair} />) : null}
          {back && look.hairdo !== 'bald' ? (<path d="M19 22 Q20 12 32 11 Q44 12 45 22 Q45 34 32 36 Q19 34 19 22" fill={look.hair} />) : null}
          {look.hairdo === 'grey' && !back ? (<path d="M20 22 Q18 30 21 34" stroke={look.hair} strokeWidth="2.2" fill="none" />) : null}
          {look.hairdo === 'grey' && !back && !side ? (<path d="M44 22 Q46 30 43 34" stroke={look.hair} strokeWidth="2.2" fill="none" />) : null}
          {look.hairdo === 'bun' ? (<circle cx={side ? 28 : 32} cy="10.5" r="4.4" fill={look.hair} stroke={ink} strokeWidth="1" />) : null}
          {look.hairdo === 'pony' ? (<ellipse cx={side ? 24 : 47} cy="31" rx="4.2" ry="8" fill={look.hair} stroke={ink} strokeWidth="1" />) : null}
          {look.hairdo === 'bald' && !back ? (<ellipse cx="32" cy="18" rx="6" ry="2.2" fill="#fff8ea" opacity="0.28" />) : null}
          {look.beard === 'chin' && !back ? (<ellipse cx={side ? 38 : 32} cy="36.4" rx="6" ry="3.2" fill={look.hair} />) : null}
          {look.beard === 'full' && !back ? (<path d="M21 30 Q19 43 32 47 Q45 43 43 30 Q36 37 32 37 Q28 37 21 30" fill={look.hair} stroke={ink} strokeWidth="0.8" />) : null}
          {look.hat === 'cap' ? (<g>
            <ellipse cx={side ? 34 : 32} cy="16" rx="12.4" ry="3.1" fill={shade} />
            <path d="M21 16 Q32 3 43 16 Z" fill={look.coat} stroke={ink} strokeWidth="1" />
            {side ? (<path d="M40 16 H50" stroke={ink} strokeWidth="1.4" />) : null}
          </g>) : null}
          {look.hat === 'wide' ? (<g>
            <ellipse cx={side ? 34 : 32} cy="16.2" rx="19" ry="3.5" fill={look.coat} stroke={ink} strokeWidth="1" />
            <path d="M23 16 Q32 1 41 16 Z" fill={shade} stroke={ink} strokeWidth="1" />
          </g>) : null}
          {look.hat === 'hood' ? (<g>
            <path d="M15 33 Q13 7 32 5 Q51 7 49 33 Q32 21 15 33" fill={look.coat} stroke={ink} strokeWidth="1.2" />
            {!back ? (<ellipse cx={side ? 35 : 32} cy="28" rx="8.2" ry="7.2" fill={look.skin} />) : null}
          </g>) : null}
          {look.hat === 'helm' ? (<g>
            <path d="M19 29 Q19 9 32 7 Q45 9 45 29 Z" fill={shade} stroke={ink} strokeWidth="1.2" />
            <rect x="21" y="23.5" width="22" height="4.2" rx="1" fill={look.trim} />
            {look.prop === 'lamp' ? (<rect x="29" y="8" width="6" height="5" rx="1" fill="#f6e2a8" stroke={ink} strokeWidth="0.6" />) : null}
          </g>) : null}
          {look.hat === 'straw' ? (<g>
            <ellipse cx={side ? 34 : 32} cy="18" rx="18.5" ry="3.3" fill="#f3d78a" stroke={ink} strokeWidth="1" />
            <path d="M25 18 Q32 5 39 18 Z" fill="#e6c56a" stroke={ink} strokeWidth="1" />
            <rect x="29" y="12" width="6" height="3" fill={look.trim} />
          </g>) : null}
          {look.hat === 'band' ? (<g>
            <rect x="19.5" y="19.5" width="25" height="4.2" rx="1.2" fill={look.trim} stroke={ink} strokeWidth="0.8" />
          </g>) : null}
          {look.hat === 'officer' ? (<g>
            <rect x="21.5" y="5.5" width="21" height="9.2" rx="1" fill={look.coat} stroke={ink} strokeWidth="1" />
            <ellipse cx={side ? 34 : 32} cy="16" rx="14.4" ry="3.3" fill={shade} stroke={ink} strokeWidth="1" />
            <rect x="21.5" y="12" width="21" height="2.5" fill={look.trim} />
          </g>) : null}
          {look.hat === 'tall' ? (<g>
            <rect x="24.5" y="1.5" width="15" height="14.5" rx="1" fill={look.coat} stroke={ink} strokeWidth="1" />
            <ellipse cx={side ? 34 : 32} cy="16" rx="10.4" ry="2.9" fill={shade} stroke={ink} strokeWidth="1" />
            <rect x="24.5" y="12" width="15" height="2.5" fill={look.trim} />
          </g>) : null}
          {eyes ? (<g>
            {!side ? (<path d="M23.4 23.2 Q26.5 21.6 29.4 23.2" fill="none" stroke={ink} strokeWidth="1" strokeLinecap="round" />) : null}
            <path d={side ? 'M37.2 23.2 Q40.2 21.6 43 23.4' : 'M34.6 23.2 Q37.5 21.6 40.6 23.2'} fill="none" stroke={ink} strokeWidth="1" strokeLinecap="round" />
            {!side ? (<ellipse cx="26.5" cy="27.2" rx="2.6" ry="3.1" fill="#24180f" />) : null}
            <ellipse cx={side ? 40.2 : 37.5} cy="27.2" rx="2.6" ry="3.1" fill="#24180f" />
            {!side ? (<circle cx="27.3" cy="26.1" r="0.85" fill="#fff8ea" />) : null}
            <circle cx={side ? 41 : 38.3} cy="26.1" r="0.85" fill="#fff8ea" />
            {!side ? (<path d="M31.2 29.4 L32 31.2 L32.8 29.4" fill="none" stroke={shadeColor(look.skin, -36)} strokeWidth="0.9" />) : null}
            <path d={side ? 'M36.4 33.2 Q39.4 35.2 42.2 33.2' : 'M29 33.2 Q32 35.4 35 33.2'} fill="none" stroke="#c46a62" strokeWidth="1.05" strokeLinecap="round" />
            {look.blush && !side ? (<ellipse cx="22" cy="31.2" rx="2.3" ry="1.35" fill="#e7a0a0" opacity="0.9" />) : null}
            {look.blush ? (<ellipse cx={side ? 43.4 : 42} cy="31.2" rx="2.3" ry="1.35" fill="#e7a0a0" opacity="0.9" />) : null}
          </g>) : null}
          </g>
          {look.tool === 'sword' ? (<g>
            <path d="M7 35 L16 33 L18.4 50 L12 57 L5.4 48 Z" fill={look.trim} stroke={shade} strokeWidth="1" />
            <rect x="50" y="28" width="3.2" height="22" rx="0.6" fill="#d5dbe3" stroke={ink} strokeWidth="0.6" />
            <rect x="46.6" y="48" width="10" height="2.4" fill={look.trim} stroke={ink} strokeWidth="0.5" />
            <rect x="50.6" y="50.2" width="2" height="6.4" fill={look.hair} />
          </g>) : null}
          {look.tool === 'great' ? (<g>
            <rect x="48.6" y="14" width="4.8" height="42" rx="0.8" fill="#d5dbe3" stroke={ink} strokeWidth="0.6" />
            <rect x="45.6" y="50" width="10.6" height="2.8" fill={look.trim} />
            <rect x="50" y="52.4" width="2.5" height="7.2" fill={look.hair} />
          </g>) : null}
          {look.tool === 'hammer' ? (<g>
            <rect x="51" y="30" width="2.6" height="30" fill={look.hair} stroke={ink} strokeWidth="0.5" />
            <rect x="42.5" y="21" width="17" height="11" rx="1.2" fill="#8d949c" stroke={ink} strokeWidth="0.8" />
          </g>) : null}
          {look.tool === 'staff' ? (<g>
            <rect x="50" y="8" width="2.6" height="58" fill={look.hair} stroke={ink} strokeWidth="0.5" />
            <circle cx="51.3" cy="9" r="4.4" fill={look.trim} stroke={ink} strokeWidth="0.7" />
            <path d="M51.3 13.2 L49 20 L53.6 20 Z" fill={look.trim} />
          </g>) : null}
          {look.tool === 'bow' ? (<g>
            <path d="M48 22 Q63 44 48 66" fill="none" stroke={look.coat} strokeWidth="2.6" />
            <path d="M48 22 L48 66" stroke="#f3e2b8" strokeWidth="1.1" />
          </g>) : null}
          {look.tool === 'book' ? (<g>
            <rect x="45.5" y="39" width="13" height="15" rx="1" fill={look.trim} stroke={ink} strokeWidth="0.7" />
            <path d="M52 39 V54" stroke={shade} strokeWidth="1" />
          </g>) : null}
          {look.tool === 'pack' ? (<g>
            <rect x="45.5" y="39" width="13" height="15" rx="2" fill={shade} stroke={ink} strokeWidth="0.8" />
            <rect x="45.5" y="39" width="13" height="4.2" fill={look.trim} />
          </g>) : null}
          {look.tool === 'rod' ? (<g>
            <path d="M46 47 L61 16" stroke={look.hair} strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M61 16 Q65.4 16 63 23" fill="none" stroke="#d5dbe3" strokeWidth="1.5" />
          </g>) : null}
          {look.tool === 'pick' ? (<g>
            <path d="M48 55 L59 29" stroke={look.hair} strokeWidth="2.3" fill="none" />
            <path d="M52 33 L63 25 L58.4 38 Z" fill="#8d949c" stroke={ink} strokeWidth="0.6" />
          </g>) : null}
          {look.tool === 'lantern' ? (<g>
            <rect x="50" y="28" width="2.3" height="37" fill={look.hair} />
            <rect x="45.6" y="13" width="11" height="13" rx="1.2" fill="#f6e2a8" stroke={ink} strokeWidth="0.7" />
            <path d="M47.6 13 H54.6 L51.1 7 Z" fill={shade} />
          </g>) : null}
          {look.prop === 'quiver' ? (<g>
            <rect x="8" y="34" width="6" height="16" rx="1.4" fill={shade} stroke={ink} strokeWidth="0.7" />
            <path d="M9.4 34 L11 26 M12.2 34 L14 27" stroke="#f3e2b8" strokeWidth="1" />
          </g>) : null}
          {look.prop === 'gavel' ? (<g>
            <rect x="6.4" y="40" width="2.2" height="16" fill={look.hair} />
            <rect x="3.2" y="36" width="8.6" height="5" rx="0.8" fill={look.trim} stroke={ink} strokeWidth="0.6" />
          </g>) : null}
          {look.prop === 'basket' ? (<g>
            <path d="M6 50 Q11 44 16 50 L15 60 H7 Z" fill={look.trim} stroke={ink} strokeWidth="0.7" />
            <path d="M8 50 Q11 46 14 50" fill="none" stroke={ink} strokeWidth="0.8" />
          </g>) : null}
          {look.prop === 'net' ? (<g>
            <path d="M6 42 Q12 38 16 46 Q12 56 6 52 Z" fill="none" stroke={look.trim} strokeWidth="1.2" />
            <path d="M8 44 L14 50 M14 44 L8 50" stroke={look.trim} strokeWidth="0.7" />
          </g>) : null}
        </g>) : null}

        {look.body === 'blob' ? (<g className="blob">
          <ellipse cx="32" cy="56" rx="18" ry="14" fill={look.coat} stroke={ink} strokeWidth="1.3" />
          <ellipse cx="32" cy="60" rx="10" ry="6" fill={look.trim} opacity="0.72" />
          <ellipse cx="24" cy="50" rx="4" ry="2.6" fill="#fff8ea" opacity="0.55" />
          {eyes ? (<g>
            <circle cx="26" cy="56" r="1.7" fill="#24180f" />
            <circle cx="37" cy="56" r="1.7" fill="#24180f" />
            <path d="M28 61 Q32 64 36 61" fill="none" stroke="#24180f" strokeWidth="1.1" />
          </g>) : null}
        </g>) : null}

        {look.body === 'quad' ? (<g transform={bulk}>
          {look.bulk === 'wide' && look.ears === 'point' ? (<ellipse cx="40" cy="46" rx="9" ry="7" fill={shade} stroke={ink} strokeWidth="0.8" />) : null}
          {look.tail ? (<path d="M16 52 Q4 46 10 36" stroke={look.coat} strokeWidth={look.fluff ? 4 : 3} fill="none" strokeLinecap="round" />) : null}
          {look.fluff ? (<ellipse cx="8" cy="34" rx="5" ry="4" fill={look.trim} stroke={ink} strokeWidth="0.6" />) : null}
          <ellipse cx="30" cy="52" rx="16" ry="11" fill={look.coat} stroke={ink} strokeWidth="1.2" />
          <ellipse cx="32" cy="56" rx="9" ry="5.5" fill={look.trim} opacity="0.85" />
          <rect className="leg-a" x="18" y="58" width="4.2" height="12" rx="1.4" fill={shade} />
          <rect className="leg-b" x="26" y="58" width="4.2" height="12" rx="1.4" fill={shade} />
          <rect className="leg-b" x="36" y="58" width="4.2" height="12" rx="1.4" fill={shade} />
          <rect className="leg-a" x="44" y="58" width="4.2" height="12" rx="1.4" fill={shade} />
          {look.ears === 'long' ? (<ellipse cx="44" cy="30" rx="2.3" ry="9" fill={look.coat} stroke={ink} strokeWidth="0.7" />) : null}
          {look.ears === 'long' ? (<ellipse cx="51" cy="30" rx="2.3" ry="9" fill={look.coat} stroke={ink} strokeWidth="0.7" />) : null}
          <circle cx="48" cy="44" r="9" fill={look.coat} stroke={ink} strokeWidth="1.1" />
          {look.ears === 'point' ? (<polygon points="42,38 47,24 52,38" fill={look.coat} stroke={ink} strokeWidth="0.7" />) : null}
          {look.ears === 'round' ? (<circle cx="44" cy="36" r="3.5" fill={look.coat} stroke={ink} strokeWidth="0.7" />) : null}
          {look.ears === 'round' ? (<circle cx="44" cy="36" r="1.6" fill={look.skin} />) : null}
          <ellipse cx={look.snout === 'long' ? 57 : 55} cy="48" rx={look.snout === 'long' ? 7 : 4.4} ry="3.3" fill={look.trim} stroke={ink} strokeWidth="0.6" />
          {look.ears === 'horn' ? (<polygon points="52,50 55,60 58,50" fill="#f4ead2" />) : null}
          {look.ears === 'horn' ? (<polygon points="58,49 62,58 64,48" fill="#f4ead2" />) : null}
          {eyes ? (<circle cx="50" cy="42" r="1.35" fill="#24180f" />) : null}
          {look.hat === 'helm' ? (<path d="M40 44 Q40 32 48 31 Q56 32 56 44 Z" fill={shade} stroke={ink} strokeWidth="0.8" />) : null}
        </g>) : null}

        {look.body === 'shroom' ? (<g transform={bulk}>
          <rect x="27" y="50" width="10" height="20" rx="4" fill={look.trim} stroke={ink} strokeWidth="0.8" />
          <ellipse cx="32" cy="44" rx="20" ry="13" fill={look.coat} stroke={ink} strokeWidth="1.2" />
          <ellipse cx="22" cy="42" rx="3.2" ry="2.2" fill="#fff8ea" opacity="0.8" />
          <ellipse cx="36" cy="36" rx="2.8" ry="2" fill="#fff8ea" opacity="0.75" />
          <ellipse cx="42" cy="46" rx="2.2" ry="1.6" fill="#fff8ea" opacity="0.6" />
          {eyes ? (<g>
            <circle cx="28" cy="50" r="1.35" fill="#24180f" />
            <circle cx="36" cy="50" r="1.35" fill="#24180f" />
          </g>) : null}
        </g>) : null}

        {look.body === 'bloom' ? (<g>
          <rect x="30" y="52" width="4" height="18" rx="2" fill={look.trim} stroke={ink} strokeWidth="0.6" />
          <ellipse cx="16" cy="48" rx="10" ry="5.5" fill={look.coat} stroke={ink} strokeWidth="0.8" />
          <ellipse cx="48" cy="48" rx="10" ry="5.5" fill={look.coat} stroke={ink} strokeWidth="0.8" />
          <ellipse cx="32" cy="36" rx="7" ry="10" fill={look.coat} stroke={ink} strokeWidth="0.8" />
          <circle cx="32" cy="46" r="4" fill={look.trim} />
        </g>) : null}

        {look.body === 'bird' ? (<g transform={bulk}>
          <polygon points="14,46 4,40 6,52" fill={look.coat} stroke={ink} strokeWidth="0.7" />
          <ellipse cx="32" cy="50" rx="14" ry="9" fill={look.coat} stroke={ink} strokeWidth="1.1" />
          <ellipse className="wing" cx="30" cy="50" rx="11" ry="5" fill={shade} />
          <circle cx="44" cy="44" r="7" fill={look.coat} stroke={ink} strokeWidth="1" />
          {look.ears === 'point' ? (<polygon points="40,40 44,30 48,40" fill={look.coat} />) : null}
          <polygon points={look.snout === 'long' ? '48,44 62,47 48,51' : '48,45 58,47 48,50'} fill="#e7b15a" stroke={ink} strokeWidth="0.5" />
          {eyes ? (<circle cx="46" cy="43" r="1.2" fill="#24180f" />) : null}
          <rect className="leg-a" x="28" y="58" width="2" height="12" fill={shade} />
          <rect className="leg-b" x="36" y="58" width="2" height="12" fill={shade} />
        </g>) : null}

        {look.body === 'crab' ? (<g transform={bulk}>
          <ellipse cx="32" cy="54" rx="14" ry="9" fill={look.coat} stroke={ink} strokeWidth="1.1" />
          <circle cx="12" cy="48" r="6.2" fill={shade} stroke={ink} strokeWidth="0.8" />
          <circle cx="52" cy="48" r="6.2" fill={shade} stroke={ink} strokeWidth="0.8" />
          <circle cx="8" cy="44" r="3" fill={look.coat} />
          <circle cx="56" cy="44" r="3" fill={look.coat} />
          <rect className="leg-a" x="20" y="60" width="3" height="9" fill={shade} />
          <rect className="leg-b" x="28" y="62" width="3" height="8" fill={shade} />
          <rect className="leg-a" x="34" y="62" width="3" height="8" fill={shade} />
          <rect className="leg-b" x="41" y="60" width="3" height="9" fill={shade} />
          <circle cx="26" cy="40" r="1.5" fill="#24180f" />
          <circle cx="38" cy="40" r="1.5" fill="#24180f" />
        </g>) : null}

        {look.body === 'coil' ? (<g>
          <path d="M14 64 C30 64 28 50 18 46 C8 40 22 30 36 34 C52 38 46 54 36 56 C30 57 50 66 58 52" stroke={look.coat} strokeWidth="7" fill="none" strokeLinecap="round" />
          <circle cx="56" cy="46" r="6" fill={look.coat} stroke={ink} strokeWidth="0.8" />
          {eyes ? (<circle cx="58" cy="45" r="1.3" fill="#24180f" />) : null}
          <polygon points="62,47 68,45 62,52" fill="#e07a6a" />
        </g>) : null}

        {look.body === 'block' ? (<g transform={bulk}>
          <rect x="16" y="56" width="32" height="14" rx="2" fill={look.coat} stroke={ink} strokeWidth="1" />
          <rect x="20" y="42" width="24" height="16" rx="2" fill={shade} stroke={ink} strokeWidth="1" />
          <rect x="24" y="26" width="16" height="18" rx="2" fill={look.coat} stroke={ink} strokeWidth="1" />
          <rect x="27" y="34" width="10" height="3.2" rx="1" fill={look.trim} />
          <rect className="leg-b" x="8" y="46" width="12" height="8" rx="1" fill={shade} stroke={ink} strokeWidth="0.7" />
          <rect className="leg-a" x="44" y="46" width="12" height="8" rx="1" fill={shade} stroke={ink} strokeWidth="0.7" />
        </g>) : null}

        {look.body === 'fish' ? (<g>
          <polygon points="14,50 2,40 2,60" fill={look.coat} stroke={ink} strokeWidth="0.7" />
          <ellipse cx="34" cy="50" rx="16" ry="9" fill={look.coat} stroke={ink} strokeWidth="1.1" />
          <ellipse cx="36" cy="54" rx="8" ry="4" fill={look.trim} opacity="0.75" />
          <polygon points="28,42 20,34 34,44" fill={shade} />
          {eyes ? (<circle cx="44" cy="48" r="1.45" fill="#24180f" />) : null}
        </g>) : null}

        {look.body === 'wisp' ? (<g>
          <circle className="wisp" cx="32" cy="42" r="16" fill={look.coat} opacity="0.32" />
          <circle cx="32" cy="46" r="8" fill={look.coat} stroke={ink} strokeWidth="0.8" />
          <circle cx="32" cy="46" r="3.2" fill={look.trim} />
          <circle className="wisp" cx="16" cy="36" r="2.1" fill={look.trim} />
          <circle className="wisp" cx="48" cy="32" r="1.6" fill={look.trim} />
        </g>) : null}

        {look.body === 'whale' ? (<g>
          <polygon points="10,48 0,38 2,54" fill={look.coat} stroke={ink} strokeWidth="0.7" />
          <ellipse cx="34" cy="50" rx="22" ry="12" fill={look.coat} stroke={ink} strokeWidth="1.2" />
          <ellipse cx="36" cy="55" rx="12" ry="5" fill={look.trim} opacity="0.8" />
          <polygon points="24,42 16,30 30,40" fill={shade} />
          {eyes ? (<circle cx="48" cy="46" r="1.5" fill="#24180f" />) : null}
        </g>) : null}
      </svg>
    </span>
    {pipText ? (<em className={['rank-pip', look.rank].filter(Boolean).join(' ')}>{pipText}</em>) : null}
  </span>

  )
}
