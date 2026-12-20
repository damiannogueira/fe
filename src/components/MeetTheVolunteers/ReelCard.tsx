"use client";

import { PlayCircleIcon } from "@phosphor-icons/react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ReelCover, ReelCoverCaption, ReelCoverPlayIcon, ReelFrame, ReelPlaceholder, ReelViewport } from "./styles";

type Props = { id: string; firstName: string; cover?: string };

function focusFrame(frame: HTMLIFrameElement | null) {
  frame?.focus();
}

export function ReelCard({ id, firstName, cover }: Props) {
  const { t } = useTranslation();
  const noticeId = useId();
  const [isActive, setIsActive] = useState(false);

  const name = <strong>{firstName}</strong>;
  const playIcon = <PlayCircleIcon size={48} aria-hidden="true" />;
  const notice = <span id={noticeId}>{t("website.meetTheVolunteers.notice")}</span>;

  return (
    <ReelViewport>
      {isActive ? (
        <ReelFrame
          ref={focusFrame}
          src={`https://www.instagram.com/reel/${id}/embed/`}
          title={t("website.meetTheVolunteers.frameTitle", { firstName })}
          allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
          allowFullScreen
        />
      ) : (
        <ReelPlaceholder
          type="button"
          aria-label={t("website.meetTheVolunteers.load", { firstName })}
          aria-describedby={noticeId}
          onClick={() => setIsActive(true)}
        >
          {cover ? (
            <>
              <ReelCover src={cover} alt="" fill unoptimized />
              <ReelCoverPlayIcon>{playIcon}</ReelCoverPlayIcon>
              <ReelCoverCaption>
                {name}
                {notice}
              </ReelCoverCaption>
            </>
          ) : (
            <>
              {name}
              {playIcon}
              {notice}
            </>
          )}
        </ReelPlaceholder>
      )}
    </ReelViewport>
  );
}
