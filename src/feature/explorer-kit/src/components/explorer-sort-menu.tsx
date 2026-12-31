import { ArrowDownUp } from "lucide-react";

import { Button } from "@timestate/packages-ui/components/button";
import {
  Menu,
  MenuGroup,
  MenuGroupLabel,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@timestate/packages-ui/components/menu";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@timestate/packages-ui/components/tooltip";

import {
  type ExplorerSortCriterion,
  type ExplorerSortDirection,
  explorerSortCriteria,
  explorerSortDirections,
} from "../store/index.js";

export type ExplorerSortLabels = {
  title: string;
  sortBy: string;
  direction: string;
  criteria: Record<ExplorerSortCriterion, string>;
  directions: Record<ExplorerSortDirection, string>;
};

export function ExplorerSortMenu({
  criterion,
  direction,
  labels,
  disabledCriteria = [],
  onCriterionChange,
  onDirectionChange,
}: {
  criterion: ExplorerSortCriterion;
  direction: ExplorerSortDirection;
  labels: ExplorerSortLabels;
  disabledCriteria?: readonly ExplorerSortCriterion[];
  onCriterionChange: (criterion: ExplorerSortCriterion) => void;
  onDirectionChange: (direction: ExplorerSortDirection) => void;
}) {
  return (
    <Menu>
      <Tooltip>
        <TooltipTrigger
          render={
            <MenuTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="size-7 sm:size-7"
                  aria-label={labels.title}
                />
              }
            />
          }
        >
          <ArrowDownUp aria-hidden className="size-4" />
        </TooltipTrigger>
        <TooltipPopup>{labels.title}</TooltipPopup>
      </Tooltip>
      <MenuPopup align="end" aria-label={labels.title}>
        <MenuGroup>
          <MenuGroupLabel>{labels.sortBy}</MenuGroupLabel>
          <MenuRadioGroup
            value={criterion}
            onValueChange={(value) => {
              const next = explorerSortCriteria.find((item) => item === value);
              if (next && !disabledCriteria.includes(next)) onCriterionChange(next);
            }}
          >
            {explorerSortCriteria.map((item) => (
              <MenuRadioItem key={item} value={item} disabled={disabledCriteria.includes(item)}>
                {labels.criteria[item]}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuGroup>
        <MenuSeparator />
        <MenuGroup>
          <MenuGroupLabel>{labels.direction}</MenuGroupLabel>
          <MenuRadioGroup
            value={direction}
            onValueChange={(value) => {
              const next = explorerSortDirections.find((item) => item === value);
              if (next) onDirectionChange(next);
            }}
          >
            {explorerSortDirections.map((item) => (
              <MenuRadioItem key={item} value={item}>
                {labels.directions[item]}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuGroup>
      </MenuPopup>
    </Menu>
  );
}
