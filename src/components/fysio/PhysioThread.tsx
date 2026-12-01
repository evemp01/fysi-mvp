import { PaperclipIcon, PaperPlaneRightIcon, PhoneIcon, PulseIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { AttachmentGrid } from "@/components/chat/AttachmentGrid";
import { MessageThread } from "@/components/chat/MessageThread";
import { FileButton } from "@/components/common/FileButton";
import { InitialsAvatar } from "@/components/common/InitialsAvatar";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupTextarea } from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import type { MediaItem, Patient } from "@/data/types";
import { formatTime } from "@/lib/dates";
import { filesToMedia, isTouchDevice } from "@/lib/media";
import { initials } from "@/lib/patient";
import { painInfo, weekAdherence, replyBy, replyByText, waitingMessage } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { useFillViewport } from "@/hooks/useFillViewport";
import { useApp } from "@/state/app-context";

/**
 * Conversation with one patient, from the physio's side, laid out like a chat app:
 * a header with the patient and actions, the messages (the only part that scrolls),
 * and a compact reply bar. Fills the window down to `bottomOffset` px from the bottom.
 * Draws no outer border: the parent frames it.
 */
export function PhysioThread({ patient, showProfileLink, bottomOffset = 42 }: { patient: Patient; showProfileLink?: boolean; bottomOffset?: number }) {
  const { update } = useApp();
  const [fillRef, height] = useFillViewport<HTMLDivElement>(bottomOffset);
  const scroller = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const a = weekAdherence(patient),
    pain = painInfo(patient),
    waiting = waitingMessage(patient);
  const late = waiting && replyBy(waiting.time) < new Date();
  const touch = isTouchDevice();

  useEffect(() => {
    if (patient.unread) update((d) => void (d.patients[patient.id].unread = 0));
  }, [patient.id, patient.unread, update]);

  // Start at the newest message, and follow new ones.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [patient.id, patient.messages.length, height]);

  const send = (body: string, files: MediaItem[] = []) => {
    if (!body.trim() && !files.length) return false;
    update((d) => {
      const p = d.patients[patient.id];
      p.messages.push({ from: "physio", text: body.trim(), time: Date.now(), media: files });
      p.seenByPatient = false;
    });
    return true;
  };

  const submit = () => {
    if (send(text, media)) {
      setText("");
      setMedia([]);
    }
  };

  return (
    <div ref={fillRef} style={{ height }} className="flex min-h-0 flex-col bg-card">
      {/* Header: who, whether they wait for an answer, and what you can do. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3">
        <InitialsAvatar className="size-10">{initials(patient)}</InitialsAvatar>
        <div className="grid min-w-0 flex-1 leading-tight">
          <strong className="truncate text-[1.05rem]">{patient.name}</strong>
          {waiting ? (
            <span className={cn("truncate text-[.88rem] font-bold", late ? "text-danger" : "text-warning-foreground")}>
              Väntar på svar sedan {formatTime(waiting.time)} · svara senast {replyByText(replyBy(waiting.time))}
            </span>
          ) : (
            <span className="truncate text-[.88rem] text-muted-foreground">{patient.diagnosis}</span>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => {
              send("Jag ringer upp dig så pratar vi om det.");
              toast.success(`Svar skickat. Kom ihåg att ringa ${patient.firstName}.`);
            }}>
            <PhoneIcon className="size-4.5" />
            <span className="max-sm:sr-only">Ring upp</span>
          </Button>
          {showProfileLink && (
            <Button asChild size="sm">
              <Link to={`/fysio/patients/${patient.id}`}>
                <span className="max-sm:hidden">Öppna profil</span>
                <span className="sm:hidden">Profil</span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* One quiet line of context, so the physio can answer without opening the profile. */}
      {patient.program.items.length > 0 && (
        <div className="flex items-start gap-2 border-b bg-brand-soft px-4 py-2 text-[.88rem]">
          <PulseIcon className="mt-0.5 size-4 shrink-0 text-brand" />
          <span>
            {a.finishedWeeks > 0 && (
              <>
                Avslutade veckor: <strong>{a.done} av {a.plan} pass</strong> ·{" "}
              </>
            )}
            Vecka {a.current.week}: <strong>{a.current.done} av {a.current.plan} pass</strong>
            {pain && (
              <>
                {" "}
                · Smärta senast <strong>{pain.last.pain}/10</strong> (gräns {patient.painLimit})
              </>
            )}
            {patient.booking && ` · Telefonmöte: ${patient.booking}`}
          </span>
        </div>
      )}

      {/* Messages: the only part that scrolls. */}
      <div
        ref={scroller}
        tabIndex={0}
        aria-label={`Meddelanden med ${patient.firstName}`}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background px-4 py-5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset">
        <div className="mx-auto max-w-3xl">
          <MessageThread messages={patient.messages} me="physio" otherName={patient.firstName} />
        </div>
      </div>

      {/* Reply bar: attach, write (grows with the text), send. */}
      <div className="grid gap-2 border-t px-3 pt-3 pb-2.5">
        <AttachmentGrid items={media} onRemove={(i) => setMedia(media.filter((_, k) => k !== i))} />
        <div className="flex items-end gap-2">
          <FileButton iconOnly multiple label={touch ? "Filma eller bifoga" : "Bifoga video eller bild"} onFiles={(files) => setMedia((m) => [...m, ...filesToMedia(files).items])}>
            <PaperclipIcon className="size-5.5" />
          </FileButton>
          <InputGroup className="flex-1 rounded-3xl">
            <InputGroupTextarea
              rows={1}
              aria-label={`Svara ${patient.firstName}`}
              placeholder={`Skriv till ${patient.firstName}`}
              className="max-h-40 min-h-0 px-4 py-3 [field-sizing:content]"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !touch) {
                  e.preventDefault();
                  submit();
                }
              }}
            />
          </InputGroup>
          <Button variant="default" size="icon" className="border-transparent bg-primary" aria-label="Skicka svar" title="Skicka svar" disabled={!text.trim() && !media.length} onClick={submit}>
            <PaperPlaneRightIcon weight="fill" />
          </Button>
        </div>
        {!touch && (
          <p className="pl-14 text-[.8rem] text-muted-foreground max-sm:hidden">
            <Kbd>Enter</Kbd> skickar, <Kbd>Shift</Kbd> + <Kbd>Enter</Kbd> ger ny rad
          </p>
        )}
      </div>
    </div>
  );
}
