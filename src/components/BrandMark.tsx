import React from 'react';

export const BrandMark: React.FC<{ size?: number }> = ({ size = 36 }) => {
  // 더이룸특수체육/아동발달연구소 공식 심볼(초록·파랑·주황 역동적 인물 모티프)을 모던 벡터로 재해석
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="11" fill="#ECFDF5" />
      <circle cx="20" cy="10.5" r="3.4" fill="#F59E0B" />
      <circle cx="11.5" cy="14" r="2.2" fill="#00B87C" />
      <circle cx="28.5" cy="14" r="2.2" fill="#2B7DE9" />
      <path
        d="M11 20.5C14.2 17.6 17.5 17 20 17C22.5 17 25.8 17.6 29 20.5"
        stroke="#00B87C"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M20 17.5V25.5M20 25.5L14.5 32M20 25.5L25.5 32"
        stroke="#2B7DE9"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
