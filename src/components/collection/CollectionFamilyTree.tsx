"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cardFrontVisual, getCollectionCard } from "@/lib/cards";
import { isCardInV1Scope } from "@/lib/v1Scope";
import {
  FAMILY_PEOPLE,
  JACOB_CHILDREN_BIRTH_ORDER,
  SHEM_TO_TERAH_IDS,
  familyChildren,
  familyInitials,
  familyPersonById,
  isFamilyPersonMet,
  type FamilyPerson,
} from "@/lib/familyTree";

function Medallion({
  person,
  met,
}: {
  person: FamilyPerson;
  met: boolean;
}) {
  const card = person.cardId ? getCollectionCard(person.cardId) : undefined;
  const art = card ? cardFrontVisual(card) : undefined;
  const showArt = art?.kind === "photo";
  return (
    <span className={`lineage-medal${met ? " is-met" : ""}${person.walkedWithGod ? " is-walked" : ""}`} aria-hidden="true">
      {showArt ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={art.src} srcSet={artSrcSet(art.src)} sizes="160px" alt="" loading="lazy" decoding="async" style={{ objectPosition: art.objectPosition }} />
      ) : (
        <span className="lineage-initial">{familyInitials(person.name)}</span>
      )}
    </span>
  );
}

function PersonButton({
  person,
  met,
  selected,
  onSelect,
  tabIndex,
}: {
  person: FamilyPerson;
  met: boolean;
  selected: boolean;
  onSelect: (person: FamilyPerson) => void;
  tabIndex: number;
}) {
  return (
    <button
      type="button"
      className={`lineage-node lineage-node-${person.branch}${met ? " is-met" : " is-unmet"}${selected ? " is-selected" : ""}`}
      role="treeitem"
      aria-selected={selected}
      aria-expanded={undefined}
      tabIndex={tabIndex}
      data-testid={`lineage-node-${person.id}`}
      data-branch={person.branch}
      data-met={met ? "true" : "false"}
      onClick={() => onSelect(person)}
    >
      <Medallion person={person} met={met} />
      <span className="lineage-node-copy">
        <strong>{person.name}</strong>
        <span className="lineage-who">{person.who}</span>
        {met ? <span className="lineage-met-tag">Met</span> : null}
      </span>
    </button>
  );
}

function clusterOf(person: FamilyPerson, completedSceneIds: readonly string[], selectedId: string | null, onSelect: (p: FamilyPerson) => void, activeId: string) {
  const spouses = (person.spouseIds ?? []).map((id) => familyPersonById(id)).filter((p): p is FamilyPerson => Boolean(p));
  const people = [person, ...spouses];
  return (
    <div className="lineage-cluster" key={person.id}>
      {people.map((item) => (
        <PersonButton
          key={item.id}
          person={item}
          met={isFamilyPersonMet(item, completedSceneIds)}
          selected={selectedId === item.id}
          onSelect={onSelect}
          tabIndex={activeId === item.id ? 0 : -1}
        />
      ))}
    </div>
  );
}

export function CollectionFamilyTree({ completedSceneIds }: { completedSceneIds: readonly string[] }) {
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<FamilyPerson | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [activeId, setActiveId] = useState("adam");
  const treeRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const visibleIds = useMemo(() => {
    const ids: string[] = [];
    for (const person of FAMILY_PEOPLE) {
      if (person.group === "shem-to-terah" && !expanded) continue;
      ids.push(person.id);
    }
    return ids;
  }, [expanded]);

  const onSelect = (person: FamilyPerson) => {
    setSelected(person);
    setOpen(true);
    setActiveId(person.id);
  };

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const onTreeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const ids = visibleIds;
    const index = Math.max(0, ids.indexOf(activeId));
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = ids[Math.min(ids.length - 1, index + 1)];
      if (next) {
        setActiveId(next);
        treeRef.current?.querySelector<HTMLElement>(`[data-testid="lineage-node-${next}"]`)?.focus();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const next = ids[Math.max(0, index - 1)];
      if (next) {
        setActiveId(next);
        treeRef.current?.querySelector<HTMLElement>(`[data-testid="lineage-node-${next}"]`)?.focus();
      }
    } else if (event.key === "Home") {
      event.preventDefault();
      const next = ids[0];
      if (next) {
        setActiveId(next);
        treeRef.current?.querySelector<HTMLElement>(`[data-testid="lineage-node-${next}"]`)?.focus();
      }
    } else if (event.key === "End") {
      event.preventDefault();
      const next = ids[ids.length - 1];
      if (next) {
        setActiveId(next);
        treeRef.current?.querySelector<HTMLElement>(`[data-testid="lineage-node-${next}"]`)?.focus();
      }
    } else if (event.key === "Enter" || event.key === " ") {
      const person = familyPersonById(activeId);
      if (person) {
        event.preventDefault();
        onSelect(person);
      }
    } else if (event.key === "ArrowRight") {
      if (!expanded && SHEM_TO_TERAH_IDS.includes(activeId as (typeof SHEM_TO_TERAH_IDS)[number]) === false) {
        const isGroup = activeId === "shem" || activeId === "generations";
        if (isGroup || activeId === "shem") {
          event.preventDefault();
          setExpanded(true);
        }
      }
    } else if (event.key === "ArrowLeft") {
      if (expanded) {
        event.preventDefault();
        setExpanded(false);
        setActiveId("shem");
      }
    }
  };

  const adam = familyPersonById("adam")!;
  const sethKidsThroughLamech = ["enosh", "kenan", "mahalalel", "jared", "enoch", "methuselah", "lamech"]
    .map((id) => familyPersonById(id)!);
  const noah = familyPersonById("noah")!;
  const terah = familyPersonById("terah")!;
  const abraham = familyPersonById("abraham")!;
  const isaac = familyPersonById("isaac")!;
  const jacob = familyPersonById("jacob")!;
  const card = selected?.cardId ? getCollectionCard(selected.cardId) : undefined;
  const showCardLink = Boolean(card && isCardInV1Scope(card));

  const earlySides = [familyPersonById("cain")!, familyPersonById("abel")!, familyPersonById("seth")!];
  const noahSons = [familyPersonById("shem")!, familyPersonById("ham")!, familyPersonById("japheth")!];
  const jacobKids = JACOB_CHILDREN_BIRTH_ORDER.map((id) => familyPersonById(id)!);
  const josephSons = familyChildren("joseph");

  return (
    <section className="lineage-section" aria-labelledby={headingId} data-testid="collection-family-tree">
      <h2 id={headingId} className="lineage-heading">
        Family Tree
      </h2>
      <p className="lineage-lead">
        The main family line from Adam to Joseph&apos;s sons, as Genesis tells it. Side branches stay visible but quieter.
        Tap a name to read a short note.
      </p>
      <div
        className="lineage-scroll"
        ref={treeRef}
        role="tree"
        aria-label="Genesis family tree"
        onKeyDown={onTreeKeyDown}
        data-testid="lineage-tree"
      >
        <div className="lineage-row">
          {clusterOf(adam, completedSceneIds, selected?.id ?? null, onSelect, activeId)}
        </div>
        <div className="lineage-row lineage-row-sides">
          {earlySides.map((person) => (
            <PersonButton
              key={person.id}
              person={person}
              met={isFamilyPersonMet(person, completedSceneIds)}
              selected={selected?.id === person.id}
              onSelect={onSelect}
              tabIndex={activeId === person.id ? 0 : -1}
            />
          ))}
        </div>
        {sethKidsThroughLamech.map((person) => (
          <div className="lineage-row" key={person.id}>
            {clusterOf(person, completedSceneIds, selected?.id ?? null, onSelect, activeId)}
          </div>
        ))}
        <div className="lineage-row">{clusterOf(noah, completedSceneIds, selected?.id ?? null, onSelect, activeId)}</div>
        <div className="lineage-row lineage-row-sides" aria-label="Noah's sons">
          {noahSons.map((person) => (
            <PersonButton
              key={person.id}
              person={person}
              met={isFamilyPersonMet(person, completedSceneIds)}
              selected={selected?.id === person.id}
              onSelect={onSelect}
              tabIndex={activeId === person.id ? 0 : -1}
            />
          ))}
        </div>
        <div className="lineage-row">
          <button
            type="button"
            className="lineage-group"
            role="treeitem"
            aria-expanded={expanded}
            aria-selected={activeId === "generations"}
            tabIndex={activeId === "generations" ? 0 : -1}
            data-testid="lineage-generations"
            onClick={() => {
              setExpanded((value) => !value);
              setActiveId("generations");
            }}
          >
            <span className="lineage-medal" aria-hidden="true">
              <span className="lineage-initial">…</span>
            </span>
            <span className="lineage-node-copy">
              <strong>Generations from Shem to Terah</strong>
              <span className="lineage-who">Arphaxad through Nahor, as named in Genesis 11. Tap to {expanded ? "hide" : "show"}.</span>
            </span>
          </button>
        </div>
        {expanded
          ? SHEM_TO_TERAH_IDS.map((id) => {
              const person = familyPersonById(id)!;
              return (
                <div className="lineage-row lineage-row-group" key={id}>
                  {clusterOf(person, completedSceneIds, selected?.id ?? null, onSelect, activeId)}
                </div>
              );
            })
          : null}
        <div className="lineage-row">{clusterOf(terah, completedSceneIds, selected?.id ?? null, onSelect, activeId)}</div>
        <div className="lineage-row lineage-row-sides">
          {[familyPersonById("haran")!, familyPersonById("lot")!].map((person) => (
            <PersonButton
              key={person.id}
              person={person}
              met={isFamilyPersonMet(person, completedSceneIds)}
              selected={selected?.id === person.id}
              onSelect={onSelect}
              tabIndex={activeId === person.id ? 0 : -1}
            />
          ))}
        </div>
        <div className="lineage-row">{clusterOf(abraham, completedSceneIds, selected?.id ?? null, onSelect, activeId)}</div>
        <div className="lineage-row lineage-row-sides">
          {[familyPersonById("hagar")!, familyPersonById("ishmael")!].map((person) => (
            <PersonButton
              key={person.id}
              person={person}
              met={isFamilyPersonMet(person, completedSceneIds)}
              selected={selected?.id === person.id}
              onSelect={onSelect}
              tabIndex={activeId === person.id ? 0 : -1}
            />
          ))}
        </div>
        <div className="lineage-row">{clusterOf(isaac, completedSceneIds, selected?.id ?? null, onSelect, activeId)}</div>
        <div className="lineage-row lineage-row-sides">
          <PersonButton
            person={familyPersonById("esau")!}
            met={isFamilyPersonMet(familyPersonById("esau")!, completedSceneIds)}
            selected={selected?.id === "esau"}
            onSelect={onSelect}
            tabIndex={activeId === "esau" ? 0 : -1}
          />
        </div>
        <div className="lineage-row">{clusterOf(jacob, completedSceneIds, selected?.id ?? null, onSelect, activeId)}</div>
        <div className="lineage-row lineage-kids" aria-label="Jacob's children">
          {jacobKids.map((person) => (
            <PersonButton
              key={person.id}
              person={person}
              met={isFamilyPersonMet(person, completedSceneIds)}
              selected={selected?.id === person.id}
              onSelect={onSelect}
              tabIndex={activeId === person.id ? 0 : -1}
            />
          ))}
        </div>
        <div className="lineage-row lineage-row-sides" aria-label="Joseph's sons">
          {josephSons.map((person) => (
            <PersonButton
              key={person.id}
              person={person}
              met={isFamilyPersonMet(person, completedSceneIds)}
              selected={selected?.id === person.id}
              onSelect={onSelect}
              tabIndex={activeId === person.id ? 0 : -1}
            />
          ))}
        </div>
      </div>

      {open && selected ? (
        <div
          className="lineage-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            className="lineage-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lineage-dialog-title"
            data-testid="lineage-dialog"
          >
            <h3 id="lineage-dialog-title">{selected.name}</h3>
            <p className="lineage-dialog-who">{selected.who}</p>
            <p className="lineage-dialog-note">{selected.note}</p>
            <p className="lineage-dialog-ref">{selected.refs}</p>
            {showCardLink && card ? (
              <Link href={`/collection?tab=cards&card=${card.id}`} className="hub-btn secondary" onClick={() => setOpen(false)}>
                View {card.title} card
              </Link>
            ) : null}
            <button type="button" className="hub-btn primary" ref={closeRef} onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
