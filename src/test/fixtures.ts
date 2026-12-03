import type { LevelId } from "../content/types";

export function validRawContent() {
  const object_list = [
    ["A", "A"], ["B", "B"], ["C", "C"], ["D", "D"], ["E", "E"],
    ["a", "a"], ["x", "X"], ["y", "Y"], ["cat", "cat"], ["bat", "bat"],
    ["mat", "mat"], ["nat", "nat"], ["cap", "cap"], ["map", "map"],
  ].map(([object_id, stimulus]) => ({ object_id, stimulus }));

  const cell = (row: number, column: number, obj_id: string) => ({
    pos: [String(row), String(column)],
    obj_id,
  });
  return {
    object_list,
    trial_list: [
      {
        trial_id: "001",
        level_id: "001",
        target_array_size: "2",
        target_array: ["A", "A"],
        obj_array: [
          cell(0, 0, "A"), cell(0, 1, "B"), cell(0, 2, "C"),
          cell(1, 0, "D"), cell(1, 1, "A"), cell(1, 2, "E"),
          cell(2, 0, "a"), cell(2, 1, "x"), cell(2, 2, "y"),
        ],
      },
      {
        trial_id: "001",
        level_id: "002",
        target_array_size: "2",
        target_array: ["A", "a"],
        obj_array: [
          cell(0, 0, "A"), cell(0, 1, "B"), cell(0, 2, "C"),
          cell(1, 0, "D"), cell(1, 1, "a"), cell(1, 2, "E"),
          cell(2, 0, "cat"), cell(2, 1, "bat"), cell(2, 2, "mat"),
        ],
      },
      {
        trial_id: "001",
        level_id: "003",
        target_array_size: "3",
        target_array: ["cat", "cat", "cat"],
        obj_array: [
          cell(0, 0, "cat"), cell(0, 1, "bat"), cell(0, 2, "cat"),
          cell(1, 0, "mat"), cell(1, 1, "nat"), cell(1, 2, "cat"),
          cell(2, 0, "cap"), cell(2, 1, "map"), cell(2, 2, "B"),
        ],
      },
    ],
  };
}

export function trialsFor(levelId: LevelId) {
  return validRawContent().trial_list.filter((trial) => trial.level_id === levelId);
}
