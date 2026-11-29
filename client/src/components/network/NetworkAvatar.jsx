import React from "react";

const NetworkAvatar = ({ user, size = "md" }) => {
  const dimensions = size === "lg" ? "h-20 w-20 text-2xl" : "h-11 w-11 text-sm";
  if (user?.profile_picture_url) {
    return (
      <img
        className={`${dimensions} shrink-0 rounded-full object-cover`}
        src={user.profile_picture_url}
        alt=""
      />
    );
  }
  return (
    <span
      className={`${dimensions} grid shrink-0 place-items-center rounded-full bg-slate-900 font-bold text-white`}
      aria-hidden="true"
    >
      {user?.name?.trim()?.charAt(0)?.toUpperCase() || "E"}
    </span>
  );
};

export default NetworkAvatar;
