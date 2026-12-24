// SPDX-License-Identifier: AGPL-3.0-or-later
//
// p5 ships types for the whole library, not for its parts (bed.ts takes only the parts it draws with).
declare module 'p5/core' {
  import p5 from 'p5';
  export default p5;
}
declare module 'p5/accessibility' {
  export default function addon(library: unknown): void;
}
declare module 'p5/shape' {
  export default function addon(library: unknown): void;
}
declare module 'p5/color' {
  export default function addon(library: unknown): void;
}
declare module 'p5/math' {
  export default function addon(library: unknown): void;
}
