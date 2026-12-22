interface CountryPolygon {
  c: string;
  n: string;
  b: Array<[number, number, number, number]>;
  p: number[][][];
}

interface DotMatrix {
  cols: number;
  rows: number;
  hexRows: string[];
}

interface WorldGeoApi {
  COUNTRIES: CountryPolygon[];
  MICRO_BOXES: Record<string, [number, number, number, number]>;
  DOT_MATRIX: DotMatrix;
  projectRobinson: (
    lat: number,
    lng: number,
    x: number,
    y: number,
    w: number,
    h: number
  ) => [number, number];
  findCountryAt: (lat: number, lng: number) => string | null;
}

interface PassportFlagsApi {
  drawFlagCircle: (ctx: CanvasRenderingContext2D, code: string, cx: number, cy: number, r: number) => void;
  drawFlagRect: (
    ctx: CanvasRenderingContext2D,
    code: string,
    x: number,
    y: number,
    w: number,
    h: number,
    radius?: number
  ) => void;
  drawFlagArt: (
    ctx: CanvasRenderingContext2D,
    rawCode: string,
    x: number,
    y: number,
    w: number,
    h: number
  ) => void;
}

interface DurationToken {
  num: string;
  unit: string;
}

interface ClientFlightRecord {
  id: string;
  isArchived?: boolean;
  date: string;
  year: number;
  distanceKm: number;
  durationMin: number;
  fromCode: string;
  fromName?: string;
  fromLat: number;
  fromLng: number;
  fromCountry: string | null;
  toCode: string;
  toName?: string;
  toLat: number;
  toLng: number;
  toCountry: string | null;
  airlineCode: string;
  airlineName: string;
}

interface ClientStayRecord {
  id: string;
  isArchived?: boolean;
  startDate: string;
  endDate: string;
  year: number;
  nights: number;
  placeKey: string;
  city: string;
  countryCode: string;
  lat: number | null;
  lng: number | null;
}

interface PassportBootPayload {
  user?: {
    id?: number;
    username?: string;
  } | null;
  settings?: {
    holderName?: string;
    hasCustomHolderName?: boolean;
    hasCustomHomeAirport?: boolean;
    homeAirport?: string;
    distanceUnit?: 'auto' | 'km' | 'mi';
  };
  flights?: ClientFlightRecord[];
  stays?: ClientStayRecord[];
  years?: number[];
  today?: string;
  pendingTrips?: number;
  body?: PassportBootPayload;
}

interface TrekHostContext {
  theme?: string;
  user?: {
    name?: string;
    avatar?: string | null;
  };
  appearance?: {
    reducedMotion?: boolean;
  };
  formats?: {
    distanceUnit?: string;
  };
  viewport?: {
    surface?: string;
    formFactor?: 'phone' | 'desktop';
    fill?: boolean;
    insets?: {
      top?: number;
      right?: number;
      bottom?: number;
      left?: number;
    };
  };
}

interface TrekClientBridge {
  invoke?: (path: string, opts?: { method?: string; body?: unknown }) => Promise<PassportBootPayload>;
  notify?: (level: 'info' | 'success' | 'warning' | 'error', msg: string) => void;
  onContext?: (cb: (ctx: TrekHostContext) => void) => void;
}

interface Window {
  WORLD_GEO?: WorldGeoApi;
  PASSPORT_FLAGS?: PassportFlagsApi;
  trek?: TrekClientBridge;
  __PASSPORT_BOOT_DATA__?: PassportBootPayload;
}

declare const module: { exports: unknown } | undefined;
