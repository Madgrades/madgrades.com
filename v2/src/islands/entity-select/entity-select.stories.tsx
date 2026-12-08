import type { Meta, StoryObj } from "@storybook/preact-vite";
import { EntitySelect } from "./entity-select.tsx";
import { fakeSubjectApi, subjectLabels } from "./entity-select.fixtures.ts";
import "../../theme/global.css";

const meta: Meta<typeof EntitySelect> = {
  component: EntitySelect,
  args: {
    kind: "subject",
    name: "subjects",
    selected: [],
    labels: subjectLabels,
    client: fakeSubjectApi(),
  },
};
export default meta;

type Story = StoryObj<typeof EntitySelect>;

export const Empty: Story = {};
export const Chosen: Story = {
  args: {
    selected: [
      { id: "266", label: "COMP SCI" },
      { id: "600", label: "MATH" },
    ],
  },
};
export const Unavailable: Story = { args: { client: fakeSubjectApi(true) } };
