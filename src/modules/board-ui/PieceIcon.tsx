/**
 * Renders Xiangqi pieces as accessible SVG/icon representations.
 *
 * @remarks
 * This module contains visual assets only; piece movement and identity are
 * defined by the Xiangqi core.
 *
 * @packageDocumentation
 */
import React from 'react';
import { PieceType } from '@xiangqi-forge/core/xiangqi-core';

/** Options for rendering an Xiangqi piece as an icon. */
export interface PieceIconProps {
  type: PieceType;
  color: string;
  highlightColor?: string | undefined;
  iconSet?: 'chess' | 'child-drawing' | undefined;
  pieceColor?: 'red' | 'black' | undefined;
}

/**
 * Child Drawing Icon Set:
 * Authentic, handcrafted naive child illustrations inspired directly by
 * children's marker drawings (feutres et crayons de couleur).
 * Each piece is designed on a 100x100 canvas with full-figure character/object art,
 * bright joyful marker fills, and distinct, unmistakable silhouettes.
 */
export const ChildDrawingPieceIcon: React.FC<PieceIconProps> = ({ type, color, pieceColor }) => {
  const isRed =
    pieceColor === 'red' ||
    color.includes('dc') ||
    color.includes('e1') ||
    color.includes('b9') ||
    color.includes('99') ||
    color.includes('a8');

  const strokeColor = isRed ? '#dc2626' : '#2563eb';
  const accentColor = isRed ? '#ef4444' : '#3b82f6';
  const lightTint = isRed ? '#fee2e2' : '#dbeafe';

  // Render on a 100x100 virtual canvas scaled into the 24x24 box
  return (
    <g transform="scale(0.24)">
      {(() => {
        switch (type) {
          case 'k': {
            // ==========================================
            // ROI / GÉNÉRAL (Crown from the drawing)
            // 3 large rounded peaks, yellow felt fill, jewel base
            // ==========================================
            return (
              <g>
                {/* Velvet Base Cushion */}
                <path
                  d="M 16 74 Q 50 78 84 74 L 84 88 Q 50 92 16 88 Z"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />

                {/* 3 Base Band Inlaid Jewels */}
                <circle cx="28" cy="81" r="4" fill="#10b981" stroke="#047857" strokeWidth="1.5" />
                <circle cx="50" cy="83" r="5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
                <circle cx="72" cy="81" r="4" fill="#f59e0b" stroke="#b45309" strokeWidth="1.5" />

                {/* Main Crown Body with 3 Big Peaks */}
                <path
                  d="M 16 74 L 18 32 Q 26 48 35 52 Q 42 34 50 16 Q 58 34 65 52 Q 74 48 82 32 L 84 74 Z"
                  fill="#facc15"
                  stroke={strokeColor}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Inner Arch / Lining */}
                <path
                  d="M 26 74 Q 50 48 74 74"
                  fill={lightTint}
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* 3 Large Pearl Balls on the Peak Tips */}
                <circle
                  cx="18"
                  cy="27"
                  r="6.5"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="3"
                />
                <circle cx="18" cy="27" r="2" fill={accentColor} />

                <circle
                  cx="50"
                  cy="12"
                  r="8"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                />
                <circle cx="50" cy="12" r="3" fill="#f59e0b" />

                <circle
                  cx="82"
                  cy="27"
                  r="6.5"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="3"
                />
                <circle cx="82" cy="27" r="2" fill={accentColor} />

                {/* Joyful Center Star on Crown */}
                <path
                  d="M 50 34 L 52.5 40 L 59 40.5 L 54 44.5 L 56 51 L 50 47 L 44 51 L 46 44.5 L 41 40.5 L 47.5 40 Z"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </g>
            );
          }

          case 'a': {
            // ==========================================
            // GARDE / CONSEILLER (The Smiling Guard in Armor)
            // Round smiling boy in silver/gold knight helmet with feather & star shield
            // ==========================================
            return (
              <g>
                {/* Waving Plume / Feather on Helmet */}
                <path
                  d="M 50 14 Q 54 4 64 6 Q 56 12 50 15"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />

                {/* Knight Helmet Dome */}
                <path
                  d="M 34 32 Q 50 12 66 32 Z"
                  fill="#cbd5e1"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                <circle cx="50" cy="14" r="3" fill="#facc15" stroke={strokeColor} strokeWidth="2" />

                {/* Round Smiling Face */}
                <circle
                  cx="50"
                  cy="38"
                  r="16"
                  fill="#fde68a"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                />

                {/* Eyes with Sparkle */}
                <circle cx="44" cy="36" r="2.5" fill="#1e293b" />
                <circle cx="45" cy="35" r="0.8" fill="#ffffff" />
                <circle cx="56" cy="36" r="2.5" fill="#1e293b" />
                <circle cx="57" cy="35" r="0.8" fill="#ffffff" />

                {/* Rosy Crayon Cheeks */}
                <circle cx="39" cy="42" r="3.5" fill="#fb7185" opacity="0.75" />
                <circle cx="61" cy="42" r="3.5" fill="#fb7185" opacity="0.75" />

                {/* Big Smile */}
                <path
                  d="M 45 42 Q 50 47 55 42"
                  fill="none"
                  stroke="#78350f"
                  strokeWidth="2"
                  strokeLinecap="round"
                />

                {/* Little Armored Tunic */}
                <path
                  d="M 36 54 L 64 54 L 68 76 L 32 76 Z"
                  fill={lightTint}
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />

                {/* Little Legs & Boots */}
                <rect x="38" y="76" width="9" height="13" rx="3" fill="#1e293b" />
                <rect x="53" y="76" width="9" height="13" rx="3" fill="#1e293b" />

                {/* Guard Shield with Golden Star */}
                <g transform="translate(48, 48)">
                  <path
                    d="M 12 4 Q 28 4 30 14 Q 30 30 20 38 Q 10 30 10 14 Z"
                    fill={accentColor}
                    stroke={strokeColor}
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 20 14 L 22 19 L 27 19.5 L 23 23 L 24.5 28 L 20 25 L 15.5 28 L 17 23 L 13 19.5 L 18 19 Z"
                    fill="#facc15"
                    stroke="#ffffff"
                    strokeWidth="1"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            );
          }

          case 'e': {
            // ==========================================
            // ÉLÉPHANT (The Adorable Baby Elephant)
            // Round chunky body, 4 feet, big floppy ear, curved trunk & tusk
            // ==========================================
            return (
              <g>
                {/* 4 Sturdy Round Feet */}
                <rect
                  x="26"
                  y="70"
                  width="10"
                  height="20"
                  rx="4"
                  fill="#94a3b8"
                  stroke={strokeColor}
                  strokeWidth="3"
                />
                <circle cx="31" cy="88" r="2" fill="#ffffff" />

                <rect
                  x="40"
                  y="68"
                  width="10"
                  height="22"
                  rx="4"
                  fill="#cbd5e1"
                  stroke={strokeColor}
                  strokeWidth="3"
                />
                <circle cx="45" cy="88" r="2" fill="#ffffff" />

                <rect
                  x="56"
                  y="68"
                  width="10"
                  height="22"
                  rx="4"
                  fill="#cbd5e1"
                  stroke={strokeColor}
                  strokeWidth="3"
                />
                <circle cx="61" cy="88" r="2" fill="#ffffff" />

                <rect
                  x="70"
                  y="70"
                  width="10"
                  height="20"
                  rx="4"
                  fill="#94a3b8"
                  stroke={strokeColor}
                  strokeWidth="3"
                />
                <circle cx="75" cy="88" r="2" fill="#ffffff" />

                {/* Chunky Round Elephant Body */}
                <ellipse
                  cx="50"
                  cy="58"
                  rx="26"
                  ry="20"
                  fill="#e2e8f0"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                />

                {/* Little Tail on Left */}
                <path
                  d="M 24 54 Q 14 62 18 72"
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="18" cy="72" r="2" fill={strokeColor} />

                {/* Decorative Saddle Blanket */}
                <path
                  d="M 38 42 Q 50 38 62 42 L 64 56 Q 50 60 36 56 Z"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="2"
                />
                <circle cx="50" cy="49" r="3" fill="#facc15" />

                {/* Curved White Tusk */}
                <path
                  d="M 72 58 Q 84 62 82 50"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="2"
                  strokeLinecap="round"
                />

                {/* Elephant Head with Big Floppy Ear */}
                <circle
                  cx="68"
                  cy="42"
                  r="16"
                  fill="#e2e8f0"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                />

                {/* Pink Inner Ear */}
                <ellipse
                  cx="58"
                  cy="44"
                  rx="8"
                  ry="11"
                  fill="#f472b6"
                  opacity="0.8"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                />

                {/* Happy Eye */}
                <circle cx="73" cy="38" r="2.5" fill="#1e293b" />
                <circle cx="74" cy="37" r="0.8" fill="#ffffff" />

                {/* Happy Curled Trunk Waving Up */}
                <path
                  d="M 80 46 C 88 52 94 48 91 36 C 89 28 80 32 82 38"
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </g>
            );
          }

          case 'h': {
            // ==========================================
            // CHEVAL (The Horse matching the original child drawing SVG)
            // Vectorized hand-drawn horse with hollow legs, spiky mane and flowing tail
            // ==========================================
            const horseColor = isRed ? '#dc2626' : '#091d9d';
            return (
              <g
                id="cheval-inkscape"
                transform="translate(50, 50) scale(0.115) translate(-356.4, -266.7)"
              >
                <path
                  id="path2"
                  style={{ fill: horseColor }}
                  d="m 321,515.57229 c -8.95404,-2.48498 -14.37631,-6.63923 -18.35053,-14.05918 -1.96146,-3.6621 -2.11172,-5.15018 -1.71787,-17.01311 0.96849,-29.17133 0.41145,-42.33498 -2.8352,-67 -1.73751,-13.2 -3.64055,-25.79227 -4.22899,-27.98281 -1.99742,-7.43573 -12.83878,-15.6086 -15.33888,-11.56336 -0.32422,0.52461 -1.69677,13.91211 -3.05011,29.75 -4.75402,55.63566 -9.39504,80.04738 -17.44159,91.74264 C 251.96266,508.27497 241.41924,513 227.79352,513 c -13.32571,0 -23.25588,-4.8137 -28.54371,-13.83671 -2.17688,-3.71455 -2.71947,-6.05666 -3.03336,-13.09351 -0.34288,-7.6868 -0.007,-9.75467 3.26468,-20.06978 8.75001,-27.5916 9.65583,-36.85906 9.82305,-100.5 0.12973,-49.37145 -0.36124,-56.41306 -4.85924,-69.69145 -2.35054,-6.93898 -25.59401,-55.14519 -37.49198,-77.75718 -3.13018,-5.9489 -6.26705,-10.68076 -7.19958,-10.86035 -0.9089,-0.17504 -5.61273,2.89448 -10.45296,6.82115 -21.21243,17.20872 -56.72631,28.76889 -77.265618,25.15082 C 63.275191,237.61996 55.510315,233.62951 49.453803,227.55838 34.950922,213.02049 29.761492,190.75398 36.392112,171.51401 40.276055,160.24403 46.228667,149.25358 55.355261,136.50188 69.713567,116.44043 87.106113,98.07324 102.76008,86.440587 112.21077,79.417671 113.19501,75.98572 110.48635,59.5 c -2.28473,-13.905475 -1.99182,-25.229573 0.78857,-30.48738 5.69365,-10.766849 17.25648,-10.436756 27.52825,0.785867 4.0635,4.439661 11.72037,18.358191 15.4743,28.128933 0.93556,2.43508 2.00466,4.123781 2.37578,3.752668 0.37111,-0.371113 1.68283,-4.66267 2.91493,-9.536794 2.89202,-11.440689 6.42863,-18.811199 11.99917,-25.006985 10.14469,-11.283335 22.57712,-12.170165 32.76905,-2.337482 8.09118,7.805981 10.63084,16.479197 11.40558,38.951173 0.28916,8.3875 0.76232,15.25 1.05147,15.25 0.28915,0 3.1205,-2.475 6.2919,-5.5 6.04398,-5.764976 8.80701,-6.652354 12.35578,-3.968197 C 236.50875,70.339312 238.89171,71 240.73658,71 245.10848,71 249,74.757723 249,78.979296 c 0,2.280102 0.5896,3.294373 2.2911,3.941279 4.32297,1.643592 5.86561,5.104271 4.34148,9.739478 -0.6641,2.019664 -0.45408,2.125692 3.23136,1.631372 7.83589,-1.051014 16.94013,7.593005 15.50156,14.717955 -0.36796,1.82244 0.19704,3.17047 2.06392,4.92431 2.78751,2.61873 3.26178,6.20921 1.28514,9.72921 -0.66801,1.1896 -6.05206,6.74308 -11.96456,12.34108 -5.9125,5.59799 -10.75,10.58718 -10.75,11.08709 0,2.47712 3.56977,-0.11732 15.12798,-10.9947 6.94539,-6.53628 13.62201,-12.19963 14.83694,-12.58523 6.37384,-2.02298 15.45703,4.12819 16.63377,11.26447 0.44744,2.71347 1.46741,4.27153 3.75773,5.74013 6.34081,4.06588 5.1178,6.64505 -11.59423,24.45075 C 287.84298,171.27306 283,176.864 283,177.3908 c 0,1.09854 0.57508,0.61314 15.68521,-13.23915 11.56201,-10.59953 14.76611,-12.39263 19.72108,-11.03647 4.07014,1.11399 9.45902,6.64995 10.17181,10.44942 0.89229,4.75635 -1.17182,7.81411 -14.02196,20.77196 C 308.20026,190.74571 303,196.43036 303,196.9691 c 0,0.53875 1.32765,1.6661 2.95034,2.50522 5.46743,2.82732 15.30724,1.89316 46.84233,-4.44707 64.70691,-13.00953 90.29414,-16.4645 122.20733,-16.5013 38.00591,-0.0438 56.09571,4.37026 73.5,17.93473 5.03368,3.92313 6.48316,4.57953 9,4.07569 19.03594,-3.81081 32.04598,-2.02816 50.92527,6.97783 33.27056,15.87105 59.41153,49.66091 70.1034,90.61577 4.37026,16.74017 4.52175,49.99722 0.26578,58.35115 -1.49494,2.93438 -4.96076,5.47106 -7.50997,5.49664 C 670.06594,361.98999 667.68793,363.35 666,365 c -3.77668,3.69183 -8.17278,4.01911 -10.4433,0.77749 -0.85618,-1.22237 -1.5567,-2.96237 -1.5567,-3.86664 0,-2.47581 -4.14181,-11.94124 -4.99455,-11.41422 -0.40885,0.25269 -1.06425,4.18181 -1.45644,8.7314 -1.22321,14.18969 -2.22789,17.98833 -5.56,21.02197 -4.36707,3.97589 -10.70253,3.88263 -14.80307,-0.2179 -2.9679,-2.96791 -2.9679,-2.96791 -3.42655,-25.25 -0.4248,-20.63728 -0.65921,-22.94605 -3.1755,-31.2766 -3.80708,-12.60389 -9.42712,-24.10265 -18.27049,-37.38191 C 594.71154,274.70858 584.22689,263 581.60699,263 579.57537,263 579,265.28603 579,273.35802 c 0,9.96332 -1.5096,21.22125 -5.54745,41.37044 -1.8989,9.47566 -3.45255,19.92128 -3.45255,23.21249 0,7.559 2.64188,14.72201 9.05061,24.5392 13.25987,20.31208 16.13922,32.43487 18.12886,76.32705 2.30145,50.77087 -2.14806,65.23565 -22.07176,71.75236 -7.45872,2.43962 -23.70809,1.65464 -30.84935,-1.4903 -6.26131,-2.75741 -11.32589,-8.06075 -13.74366,-14.39159 -1.93694,-5.07182 -1.80456,-12.57731 0.54111,-30.67767 1.9509,-15.05419 -1.23529,-52.77351 -4.36958,-51.72874 -1.49437,0.49812 -2.83405,7.45542 -7.17619,37.26768 -1.99956,13.72858 -4.29118,27.8397 -5.0925,31.35803 -3.18315,13.9763 -10.92667,23.40877 -23.16545,28.2181 -4.49361,1.7658 -7.85262,2.27396 -15.35291,2.32263 -9.06109,0.0588 -9.98846,-0.13504 -16.496,-3.44803 -5.75544,-2.93009 -7.41147,-4.37433 -10.01867,-8.73736 -5.63745,-9.43404 -5.19624,-16.99083 2.49613,-42.75231 C 456.97275,439.44674 460,425.00813 460,417.77442 c 0,-8.78468 -2.28494,-14.46745 -9.35823,-23.27442 -11.19015,-13.93289 -8.78202,-13.06148 -27.87344,-10.08627 -9.04433,1.40947 -23.15465,3.04792 -31.35628,3.64101 -31.14764,2.2524 -27.78807,0.72798 -27.08612,12.29041 0.33907,5.58517 1.28658,18.25485 2.10557,28.15485 5.33253,64.45937 4.06704,74.83288 -10.20677,83.66723 -7.41049,4.5865 -24.8821,6.27542 -35.22473,3.40506 z m 21.21604,-22.70543 c 3.29837,-1.73156 4.07564,-8.28154 3.42557,-28.86686 -0.83546,-26.45631 -4.75993,-70.95537 -6.507,-73.78219 -0.69225,-1.12008 -18.98554,-3.41695 -20.38461,-2.55946 -1.2129,0.7434 -0.88611,5.70939 1.72014,26.14036 4.28364,33.5804 4.80903,42.90577 3.4071,60.47486 -1.12713,14.12515 -1.09353,15.93871 0.32144,17.35368 3.12489,3.1249 13.1167,3.81234 18.01736,1.23961 z m -107.85182,-3.24568 c 1.81499,-0.75835 4.2424,-2.57691 5.39425,-4.04125 4.23067,-5.37843 9.03453,-32.55112 12.21263,-69.07993 1.10059,-12.65 2.46881,-28.40221 3.0405,-35.00491 1.12575,-13.00192 4.1239,-27.08198 6.19472,-29.09199 1.70494,-1.65488 13.02591,-5.4031 16.31931,-5.4031 5.93829,0 12.07191,2.41789 16.97437,6.69134 9.86763,8.60156 17.08429,10.46283 48.16496,12.42234 40.59757,2.55952 81.684,-2.70782 130.5373,-16.73505 16.76259,-4.81304 20.15165,-5.4843 25.79774,-5.10963 11.14912,0.73984 17.50219,5.45897 26.56265,19.731 2.61871,4.125 8.27147,12.95286 12.56168,19.61748 4.29021,6.66461 8.73913,14.4991 9.88649,17.40997 5.12031,12.99034 7.56512,51.26541 4.54901,71.21781 -2.02302,13.38281 -1.58749,15.06695 4.35696,16.84796 4.8313,1.44749 12.29268,0.43779 14.4597,-1.95675 2.62358,-2.89902 3.62365,-11.32887 3.62108,-30.52296 -0.004,-30.94939 -2.53789,-54.9644 -7.07993,-67.10408 C 566.82791,386.59685 562.81497,379.39261 559,373.5 549.64181,359.04532 547.83704,354.04145 547.27809,341 c -0.407,-9.49628 -0.0412,-12.45965 3.82659,-31 4.03419,-19.33797 4.27663,-21.43529 4.27702,-37 4.6e-4,-18.81634 -1.48391,-26.18062 -7.94974,-39.44057 C 535.31268,208.70554 513.31047,199.77522 468,201.31935 c -28.55557,0.97314 -48.86874,3.9013 -108.5,15.64035 -19.25,3.78956 -37.74146,7.18485 -41.09213,7.54507 -21.78822,2.34242 -38.26689,-9.80571 -77.77881,-57.33874 -28.0297,-33.71988 -40.28147,-51.31146 -44.28441,-63.58533 -2.54001,-7.788204 -2.63919,-8.967523 -2.74002,-32.5807 -0.10955,-25.651675 -0.77776,-30 -4.61016,-30 -4.59037,0 -8.37982,9.41607 -10.55314,26.2226 -0.8732,6.75257 -1.80928,13.788784 -2.08017,15.63603 -0.2709,1.847247 -1.65369,4.434747 -3.07287,5.75 C 170.87434,90.845803 169.95715,91 159.06408,91 145.60527,91 138.64231,92.477973 128.5,97.487597 106.09627,108.55354 74.862756,142.56631 61.192841,170.78396 c -3.731965,7.70358 -4.577529,10.52985 -4.967277,16.60295 -0.413253,6.43936 -0.135439,8.06382 2.311585,13.51652 3.340609,7.44387 10.806997,14.6953 16.166084,15.70067 7.369175,1.38247 29.547917,-1.89757 38.046767,-5.62678 5.00038,-2.19412 5.17965,-3.23288 2.29729,-13.31195 -2.20978,-7.7272 -5.70718,-14.17626 -10.66247,-19.66118 C 102.52317,175.94356 101,173.22257 101,171.95754 101,168.66608 103.82318,166 107.3086,166 c 5.74525,0 16.43725,14.69763 19.58706,26.92513 0.91032,3.53382 2.1792,6.59982 2.81973,6.81333 0.64053,0.21351 6.33669,-4.56429 12.65812,-10.61734 12.58228,-12.04808 15.35853,-13.4168 22.73267,-11.20745 4.90389,1.46924 9.69043,6.20438 14.45637,14.30113 6.77244,11.50553 43.31715,83.18243 45.84067,89.90949 5.91746,15.77448 6.10333,18.23872 6.02472,79.87571 -0.0928,72.782 -0.82931,80.75918 -10.13904,109.81928 -2.84303,8.87444 -3.42424,11.89369 -2.69097,13.97874 1.71123,4.86587 9.02572,6.63955 15.76629,3.82316 z M 133.21257,137.49339 C 129.89122,136.05034 127,131.20373 127,127.07917 c 0,-6.65165 7.06411,-11.5703 15.60048,-10.86239 7.62485,0.63231 10.39952,3.37146 10.39952,10.2664 0,5.76161 -0.95677,7.42416 -6,10.42604 -4.04616,2.4084 -9.09631,2.62237 -13.78743,0.58417 z M 485.0156,487.13201 c 5.90581,-3.1661 7.41906,-7.80138 11.95901,-36.63201 2.25182,-14.3 4.98162,-30.05 6.06623,-35 4.97541,-22.70705 5.23676,-24.68167 3.99893,-30.21292 C 505.55229,378.64036 498.03418,368 494.82531,368 c -3.16383,0 -25.49493,6.03793 -27.35121,7.39528 -1.3697,1.00155 -0.89621,1.99493 3.63589,7.62811 10.1488,12.61448 13.06114,23.12127 11.14965,40.22437 -1.18617,10.61316 -7.21559,35.70927 -11.69492,48.67739 -4.4823,12.97677 -3.07686,17.07485 5.85587,17.07485 3.08001,0 6.49507,-0.74221 8.59501,-1.86799 z M 658.12656,328.75872 c -0.56886,-1.7923 -2.19089,-8.49386 -3.6045,-14.89236 -1.41362,-6.3985 -3.90077,-15.56996 -5.52701,-20.38102 C 645.4134,282.88945 636.69451,267.98655 630.81363,262.40849 626.65944,258.46822 617,252.26242 617,253.5338 c 0,0.33996 2.02152,3.24523 4.49226,6.45615 8.91159,11.58127 23.80658,38.93875 27.50059,50.51005 0.70233,2.2 2.7273,7.6 4.49993,12 1.77263,4.4 3.56431,8.9 3.98152,10 1.23091,3.24542 1.81197,-0.0874 0.65226,-3.74128 z M 138.3602,72.97741 C 139.96313,71.490749 131.24211,49 129.06272,49 c -0.5845,0 -1.06202,0.3375 -1.06117,0.75 0.002,1.208662 4.03701,22.622709 4.53471,24.068951 0.45885,1.333358 4.0363,0.816427 5.82394,-0.841541 z"
                />
              </g>
            );
          }

          case 'r': {
            // ==========================================
            // CHAR / TOUR (The Castle Tower from the drawing)
            // Stone battlements, brick lines, wooden door, fluttering flag
            // ==========================================
            return (
              <g>
                {/* Stone Base Platform */}
                <rect
                  x="18"
                  y="78"
                  width="64"
                  height="12"
                  rx="3"
                  fill="#cbd5e1"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                />

                {/* Main Castle Tower Body */}
                <path
                  d="M 24 78 L 28 38 L 72 38 L 76 78 Z"
                  fill="#f8fafc"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />

                {/* Hand-drawn Brick Pattern Lines */}
                <line
                  x1="30"
                  y1="48"
                  x2="70"
                  y2="48"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeDasharray="8 6"
                />
                <line
                  x1="28"
                  y1="58"
                  x2="72"
                  y2="58"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeDasharray="6 8"
                />
                <line
                  x1="26"
                  y1="68"
                  x2="74"
                  y2="68"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeDasharray="8 6"
                />

                {/* Arched Castle Gateway Door */}
                <path
                  d="M 40 78 V 62 Q 50 54 60 62 V 78 Z"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="3"
                />
                <circle cx="56" cy="68" r="1.8" fill="#facc15" />

                {/* Crenellated Parapet with 3 Teeth */}
                <path
                  d="M 20 38 H 32 V 24 H 42 V 34 H 58 V 24 H 68 V 38 H 80 V 42 H 20 Z"
                  fill="#f8fafc"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {/* High Flagpole & Fluttering Pennant */}
                <line
                  x1="50"
                  y1="24"
                  x2="50"
                  y2="6"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 50 6 L 74 13 L 50 20 Z"
                  fill="#facc15"
                  stroke={strokeColor}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </g>
            );
          }

          case 'c': {
            // ==========================================
            // CANON (The Wheeled Toy Cannon from the drawing)
            // Tilted barrel on spoked cart wheel, smoke cloud & star spark
            // ==========================================
            return (
              <g>
                {/* Tilted Cannon Barrel */}
                <path
                  d="M 24 64 L 62 34 L 70 44 L 32 74 Z"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />

                {/* Muzzle Rim */}
                <ellipse
                  cx="66"
                  cy="39"
                  rx="5"
                  ry="7"
                  transform="rotate(-36 66 39)"
                  fill="#facc15"
                  stroke={strokeColor}
                  strokeWidth="3"
                />

                {/* Breech Round Knob */}
                <circle cx="24" cy="72" r="5" fill="#facc15" stroke={strokeColor} strokeWidth="3" />

                {/* Puffy White Smoke Cloud Emerging from Muzzle */}
                <path
                  d="M 72 32 C 72 20 86 18 90 26 C 96 24 100 32 96 38 C 100 46 88 52 82 46 C 76 50 70 42 74 36 Z"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {/* Golden Spark Star Inside Smoke */}
                <path
                  d="M 85 28 L 86.5 32 L 91 32.5 L 87.5 35.5 L 88.5 40 L 85 37 L 81.5 40 L 82.5 35.5 L 79 32.5 L 83.5 32 Z"
                  fill="#facc15"
                  stroke="#f59e0b"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />

                {/* Carriage Trail Frame on Ground */}
                <path
                  d="M 32 72 L 14 86 H 24"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Large Round Spoked Carriage Wheel */}
                <circle
                  cx="44"
                  cy="68"
                  r="18"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="4"
                />

                {/* 6 Wheel Spokes */}
                <line x1="44" y1="50" x2="44" y2="86" stroke={strokeColor} strokeWidth="2.5" />
                <line x1="28" y1="59" x2="60" y2="77" stroke={strokeColor} strokeWidth="2.5" />
                <line x1="28" y1="77" x2="60" y2="59" stroke={strokeColor} strokeWidth="2.5" />

                {/* Wheel Center Hub */}
                <circle
                  cx="44"
                  cy="68"
                  r="5"
                  fill="#facc15"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                />
              </g>
            );
          }

          case 'p': {
            // ==========================================
            // SOLDAT / PION (The Smiling Boy from the drawing)
            // Spiky brown hair, smiling face, bright t-shirt, shorts, waving hand
            // ==========================================
            return (
              <g>
                {/* Spiky Brown Hair */}
                <path
                  d="M 32 26 Q 36 12 44 14 Q 50 8 56 12 Q 64 10 68 24 Z"
                  fill="#78350f"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {/* Round Smiling Face */}
                <circle
                  cx="50"
                  cy="30"
                  r="16"
                  fill="#fde68a"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                />

                {/* Two Happy Dot Eyes with Sparkle */}
                <circle cx="44" cy="28" r="2.5" fill="#1e293b" />
                <circle cx="45" cy="27" r="0.8" fill="#ffffff" />
                <circle cx="56" cy="28" r="2.5" fill="#1e293b" />
                <circle cx="57" cy="27" r="0.8" fill="#ffffff" />

                {/* Rosy Cheeks */}
                <circle cx="38" cy="34" r="3" fill="#fb7185" opacity="0.8" />
                <circle cx="62" cy="34" r="3" fill="#fb7185" opacity="0.8" />

                {/* Big Joyful Open Smile */}
                <path
                  d="M 44 34 Q 50 42 56 34 Z"
                  fill="#ef4444"
                  stroke="#78350f"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />

                {/* Waving Arm (Left in viewer's view) */}
                <path
                  d="M 34 50 Q 20 40 18 28 Q 22 28 26 34"
                  fill="#fde68a"
                  stroke={strokeColor}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Waving hand fingers */}
                <circle
                  cx="18"
                  cy="27"
                  r="3"
                  fill="#fde68a"
                  stroke={strokeColor}
                  strokeWidth="1.5"
                />

                {/* Other Arm Resting Down */}
                <path
                  d="M 66 50 Q 76 60 74 70"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Colorful T-shirt */}
                <path
                  d="M 34 46 L 66 46 L 68 68 L 32 68 Z"
                  fill={accentColor}
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                {/* T-shirt Collar */}
                <path
                  d="M 44 46 Q 50 52 56 46"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Little Shorts */}
                <path
                  d="M 34 68 H 66 V 78 H 52 V 74 H 48 V 78 H 34 Z"
                  fill="#059669"
                  stroke={strokeColor}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />

                {/* Two Little Legs & Shoes */}
                <line
                  x1="42"
                  y1="78"
                  x2="42"
                  y2="88"
                  stroke="#fde68a"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <ellipse
                  cx="40"
                  cy="89"
                  rx="5"
                  ry="3"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="2"
                />

                <line
                  x1="58"
                  y1="78"
                  x2="58"
                  y2="88"
                  stroke="#fde68a"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <ellipse
                  cx="60"
                  cy="89"
                  rx="5"
                  ry="3"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="2"
                />
              </g>
            );
          }

          default:
            return null;
        }
      })()}
    </g>
  );
};

/** Renders a piece with the selected icon style and accessible label. */
export const PieceIcon: React.FC<PieceIconProps> = ({
  type,
  color,
  highlightColor = '#fffdfa',
  iconSet = 'chess',
  pieceColor,
}) => {
  if (iconSet === 'child-drawing') {
    return (
      <ChildDrawingPieceIcon
        type={type}
        color={color}
        highlightColor={highlightColor}
        pieceColor={pieceColor}
      />
    );
  }

  switch (type) {
    case 'k': // Roi / Général (Imperial Crown)
      return (
        <g>
          {/* Crown Base Rim */}
          <path d="M 5 18 H 19 V 20 H 5 Z" fill={color} />
          {/* Crown Spikes */}
          <path
            d="M 5 17 L 4 10 L 8.5 13.5 L 12 6 L 15.5 13.5 L 20 10 L 19 17 Z"
            fill={color}
            stroke={color}
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
          {/* Pearl finials */}
          <circle cx="4" cy="9.5" r="1.3" fill={color} />
          <circle cx="12" cy="5" r="1.5" fill={color} />
          <circle cx="20" cy="9.5" r="1.3" fill={color} />
          {/* Inlaid Jewels */}
          <circle cx="12" cy="12" r="1.2" fill={highlightColor} />
          <circle cx="8" cy="14" r="1" fill={highlightColor} />
          <circle cx="16" cy="14" r="1" fill={highlightColor} />
        </g>
      );

    case 'a': // Garde / Conseiller (Imperial Guard Shield)
      return (
        <g>
          {/* Outer Shield */}
          <path
            d="M 12 3.5 L 19 6 V 12.5 C 19 16.8 16 19.8 12 21 C 8 19.8 5 16.8 5 12.5 V 6 Z"
            fill={color}
          />
          {/* Inner Shield Inlay */}
          <path
            d="M 12 5.5 L 17.5 7.6 V 12.3 C 17.5 15.6 15.1 18.1 12 19.2 C 8.9 18.1 6.5 15.6 6.5 12.3 V 7.6 Z"
            fill={highlightColor}
          />
          {/* Guard Emblem */}
          <path
            d="M 12 8 V 16.5 M 8.5 11.5 H 15.5"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="12" cy="11.5" r="1.4" fill={color} />
        </g>
      );

    case 'e': // Éléphant (Elephant Head, Ears & Tusks)
      return (
        <g>
          {/* Elephant Head with Broad Ears & Trunk */}
          <path
            d="M 7 9 C 4 8 2.5 10.5 2.5 13 C 2.5 15.5 4.5 17 7 16 C 7 18 8.5 19.5 10 20 C 10.8 20.3 11.5 20.8 12 21.5 C 12.5 20.8 13.2 20.3 14 20 C 15.5 19.5 17 18 17 16 C 19.5 17 21.5 15.5 21.5 13 C 21.5 10.5 20 8 17 9 C 16 6 14 4.5 12 4.5 C 10 4.5 8 6 7 9 Z"
            fill={color}
          />
          {/* Inlaid Eyes */}
          <circle cx="9.5" cy="10" r="1" fill={highlightColor} />
          <circle cx="14.5" cy="10" r="1" fill={highlightColor} />
          {/* Left Tusk */}
          <path
            d="M 9.5 14 C 8 14.5 6.5 16 6 18 C 7.5 17.5 9 16.5 9.8 15 Z"
            fill={highlightColor}
          />
          {/* Right Tusk */}
          <path
            d="M 14.5 14 C 16 14.5 17.5 16 18 18 C 16.5 17.5 15 16.5 14.2 15 Z"
            fill={highlightColor}
          />
          {/* Trunk Center Definition */}
          <path
            d="M 12 12 V 19 C 12 19.8 12.8 20.2 13.5 19.8"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );

    case 'h': // Cheval (Horse / Knight Profile)
      return (
        <g>
          {/* Horse / Knight Bust - Slender arched neck and sculpted profile */}
          <path
            d="M 6.5 21 C 6.5 18.2 7.5 16 9.2 14.2 C 10 13.5 9.8 12.4 8.5 11.5 C 6.8 10.4 4.8 11.2 3.8 10.5 C 3 9.8 3.2 8.6 4.5 7.8 C 6.2 6.8 8.8 6.5 10.5 6.8 L 11 3.2 C 11.4 2.5 12.4 2.5 13 3.2 L 13.5 4.4 C 14.4 3.5 15.4 3.8 16 4.6 C 16.4 5.2 16.2 6.2 15.6 7 C 17 9.2 17.8 12.2 17.6 15.5 C 17.4 18 17 20 16.8 21 Z"
            fill={color}
          />
          {/* Eye */}
          <circle cx="9.8" cy="8.2" r="1" fill={highlightColor} />
          {/* Muzzle / Bridle curve */}
          <path
            d="M 5.2 9.8 C 6.8 10.5 8.5 10.2 9.5 9"
            stroke={highlightColor}
            strokeWidth="1"
            strokeLinecap="round"
            fill="none"
          />
          {/* Flowing Mane Highlights */}
          <path
            d="M 15 7.8 C 16 10.5 16 13.2 15.4 15.8"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 15.8 15.5 C 16.2 17.5 16 19.5 15.5 20.8"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );

    case 'r': // Char / Tour (Fortress / Chariot)
      return (
        <g>
          {/* Base Platform */}
          <path d="M 5 18 H 19 V 21 H 5 Z" fill={color} />
          {/* Tower Body */}
          <path d="M 6.5 18 L 7.5 10 H 16.5 L 17.5 18 Z" fill={color} />
          {/* Crenellated Battlements */}
          <path d="M 5 5 H 8 V 8 H 10.5 V 5 H 13.5 V 8 H 16 V 5 H 19 V 10 H 5 Z" fill={color} />
          {/* Center Arrow-Slit Window */}
          <rect x="11" y="11" width="2" height="3.5" rx="1" fill={highlightColor} />
          {/* Gateway Archway */}
          <path d="M 10 18 C 10 16 14 16 14 18 Z" fill={highlightColor} />
        </g>
      );

    case 'c': // Canon (Artillery Cannon)
      return (
        <g>
          {/* Cannon Barrel */}
          <path d="M 6 15 L 17 7.5 L 18.5 9.5 L 7.5 17 Z" fill={color} />
          {/* Muzzle Rim */}
          <path d="M 16.5 6 L 20 8.5 L 18.5 10.5 L 15 8 Z" fill={color} />
          {/* Breech Knob */}
          <circle cx="6" cy="16.5" r="1.8" fill={color} />
          {/* Carriage Wheel */}
          <circle cx="10" cy="16" r="4.5" fill={highlightColor} stroke={color} strokeWidth="1.8" />
          <circle cx="10" cy="16" r="1.3" fill={color} />
          <line x1="10" y1="11.8" x2="10" y2="20.2" stroke={color} strokeWidth="1.2" />
          <line x1="5.8" y1="16" x2="14.2" y2="16" stroke={color} strokeWidth="1.2" />
          {/* Carriage Trail Frame */}
          <path d="M 6 17 L 3 20 H 6 L 8.5 18" fill={color} />
        </g>
      );

    case 'p': // Soldat / Pion (Spear / Halberd Blade)
      return (
        <g>
          {/* Halberd / Spear Tip */}
          <path
            d="M 12 2.5 L 16 8.5 C 16 10.5 14.5 12 13.5 12.5 L 16.5 15 L 15 16.5 L 12.8 14.5 V 21 H 11.2 V 14.5 L 9 16.5 L 7.5 15 L 10.5 12.5 C 9.5 12 8 10.5 8 8.5 Z"
            fill={color}
          />
          {/* Center Spine Inlay */}
          <line
            x1="12"
            y1="3.5"
            x2="12"
            y2="13"
            stroke={highlightColor}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="9" r="1" fill={highlightColor} />
        </g>
      );

    default:
      return null;
  }
};
