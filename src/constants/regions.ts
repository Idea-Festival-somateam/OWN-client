export interface RegionItem {
  code: string;
  name: string;
  children: RegionItem[];
}

export const REGION_DATA: RegionItem[] = [
  {
    code: "SEOUL",
    name: "서울특별시",
    children: [
      {
        code: "SEOUL_GANGNAM",
        name: "강남구",
        children: [
          { code: "YEOKSAM", name: "역삼동", children: [] },
          { code: "SAMSUNG", name: "삼성동", children: [] },
          { code: "DOGOK", name: "도곡동", children: [] },
        ],
      },
      {
        code: "SEOUL_MAPO",
        name: "마포구",
        children: [
          { code: "SEOGYO", name: "서교동", children: [] },
          { code: "HAPJEONG", name: "합정동", children: [] },
        ],
      },
    ],
  },
  {
    code: "BUSAN",
    name: "부산광역시",
    children: [
      {
        code: "BUSAN_HAEUNDAE",
        name: "해운대구",
        children: [
          { code: "U_DONG", name: "우동", children: [] },
          { code: "JWA_DONG", name: "좌동", children: [] },
        ],
      },
    ],
  },
  { code: "DAEGU", name: "대구광역시", children: [] },
  { code: "INCHEON", name: "인천광역시", children: [] },
  {
    code: "GWANGJU",
    name: "광주광역시",
    children: [
      {
        code: "GWANGJU_SEO",
        name: "서구",
        children: [
          { code: "CHIPYEONG", name: "치평동", children: [] },
          { code: "SANGMU", name: "상무동", children: [] },
          { code: "PUNGAM", name: "풍암동", children: [] },
          { code: "GEUMHO", name: "금호동", children: [] },
        ],
      },
      {
        code: "GWANGJU_DONG",
        name: "동구",
        children: [
          { code: "CHUNGJANG", name: "충장동", children: [] },
          { code: "JISAN", name: "지산동", children: [] },
        ],
      },
      {
        code: "GWANGJU_NAM",
        name: "남구",
        children: [{ code: "BONGSUN", name: "봉선동", children: [] }],
      },
      {
        code: "GWANGJU_BUK",
        name: "북구",
        children: [{ code: "YONGBONG", name: "용봉동", children: [] }],
      },
      {
        code: "GWANGJU_GWANGSAN",
        name: "광산구",
        children: [{ code: "SUWAN", name: "수완동", children: [] }],
      },
    ],
  },
  { code: "DAEJEON", name: "대전광역시", children: [] },
  { code: "ULSAN", name: "울산광역시", children: [] },
  { code: "SEJONG", name: "세종특별자치시", children: [] },
  { code: "GYEONGGI", name: "경기도", children: [] },
  { code: "GANGWON", name: "강원특별자치도", children: [] },
  { code: "CHUNGBUK", name: "충청북도", children: [] },
  { code: "CHUNGNAM", name: "충청남도", children: [] },
  { code: "JEONBUK", name: "전북특별자치도", children: [] },
  { code: "JEONNAM", name: "전라남도", children: [] },
  { code: "GYEONGBUK", name: "경상북도", children: [] },
  { code: "GYEONGNAM", name: "경상남도", children: [] },
  { code: "JEJU", name: "제주특별자치도", children: [] },
];
