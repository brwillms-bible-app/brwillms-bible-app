import {
  ESAU_LINE_TREE,
  GENESIS_5_LINE,
  JACOB_SONS_TREE,
  NOAH_SONS,
  SHEM_LINE,
  TERAH_SONS,
  type FamilyTreePerson,
  type GroupedFamilyTree,
} from "@/lib/scenes/genesisExtras";

type LineKind = "adam-to-noah" | "shem-line";
type GroupKind = "jacobs-sons" | "esaus-line";
export type TreeKind = LineKind | GroupKind;

const LINE_TREES: Record<LineKind, { heading: string; intro: string; line: FamilyTreePerson[]; sons: string[]; sonsLabel: string; highlight?: string }> = {
  "adam-to-noah": {
    heading: "🌿 The family line from Adam to Noah",
    intro: "Each name is a father and his son. Ages are the years given in Genesis 5.",
    line: GENESIS_5_LINE,
    sons: NOAH_SONS,
    sonsLabel: "Noah's sons",
    highlight: "Noah",
  },
  "shem-line": {
    heading: "🌿 The family line from Shem to Terah",
    intro: "Each name is a father and his son. Ages are the years given in Genesis 11:10-26.",
    line: SHEM_LINE,
    sons: TERAH_SONS,
    sonsLabel: "Terah's sons",
    highlight: "Terah",
  },
};

const GROUP_TREES: Record<GroupKind, GroupedFamilyTree> = {
  "jacobs-sons": JACOB_SONS_TREE,
  "esaus-line": ESAU_LINE_TREE,
};

function isGroupTree(tree: TreeKind): tree is GroupKind {
  return tree === "jacobs-sons" || tree === "esaus-line";
}

function GroupedTree({ data }: { data: GroupedFamilyTree }) {
  return (
    <section className="card family-tree" data-testid="family-tree" aria-labelledby="family-tree-heading">
      <h3 id="family-tree-heading">{data.heading}</h3>
      <p className="muted">{data.intro}</p>
      {data.groups.map((group) => (
        <div className="family-tree-group" key={group.mother}>
          <h4>{group.mother}</h4>
          <span className="family-tree-ref">{group.refs}</span>
          <ul className="family-tree-sons" aria-label={`Children of ${group.mother}`}>
            {group.children.map((child) => (
              <li key={child}>{child}</li>
            ))}
          </ul>
          {group.note ? <p className="family-tree-note">{group.note}</p> : null}
        </div>
      ))}
      {data.closing ? <p className="family-tree-closing muted">{data.closing}</p> : null}
    </section>
  );
}

/** Illustrated family tree: a father-son line, or a grouped-children tree (Jacob's sons, Esau's line). */
export function FamilyTree({ tree = "adam-to-noah" }: { tree?: TreeKind }) {
  if (isGroupTree(tree)) {
    return <GroupedTree data={GROUP_TREES[tree]} />;
  }
  const data = LINE_TREES[tree];
  return (
    <section className="card family-tree" data-testid="family-tree" aria-labelledby="family-tree-heading">
      <h3 id="family-tree-heading">{data.heading}</h3>
      <p className="muted">{data.intro}</p>
      <ol className="family-tree-line">
        {data.line.map((person, i) => (
          <li
            key={person.name}
            className={`family-tree-person${person.walkedWithGod ? " walked" : ""}${person.name === data.highlight ? " noah" : ""}`}
            data-testid="family-tree-person"
          >
            <span className="family-tree-gen" aria-hidden="true">
              {i + 1}
            </span>
            <div className="family-tree-body">
              <strong>{person.name}</strong>
              <span className="family-tree-ages">
                {person.lifespan ? `Lived ${person.lifespan} years` : null}
                {person.lifespan && person.child ? " · " : null}
                {person.child
                  ? `father of ${person.child} at ${person.fatherAt}`
                  : `father of ${data.sons.join(", ").replace(/, ([^,]*)$/, ", and $1")} at ${person.fatherAt}`}
              </span>
              {person.note ? <span className="family-tree-note">{person.note}</span> : null}
              <span className="family-tree-ref">{person.refs}</span>
            </div>
          </li>
        ))}
      </ol>
      <ul className="family-tree-sons" aria-label={data.sonsLabel}>
        {data.sons.map((son) => (
          <li key={son}>{son}</li>
        ))}
      </ul>
    </section>
  );
}
