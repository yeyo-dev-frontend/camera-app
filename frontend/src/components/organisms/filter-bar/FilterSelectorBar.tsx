import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { ScrollView } from "react-native";

import { CAMERA_FILTERS } from "../../../constants/filters";
import type { FilterPreset } from "../../../types/filters";
import { Box } from "../../atoms";
import { FilterChipItem } from "../../molecules/filter-controls/FilterChipItem";
import { IntensityStepper } from "../../molecules/filter-controls/IntensityStepper";

export interface FilterSelectorBarProps {
  readonly filters?: FilterPreset[];
  readonly activeFilterId: string;
  readonly onSelectFilter: (filterId: string) => void;
  readonly disabled: boolean;
  readonly intensity: number;
  readonly onChangeIntensity: (value: number) => void;
}

function FilterSelectorBarImpl({
  filters = CAMERA_FILTERS,
  activeFilterId,
  onSelectFilter,
  disabled,
  intensity,
  onChangeIntensity,
}: FilterSelectorBarProps) {
  return (
    <Box
      className="absolute bottom-0 left-0 right-0 pt-5 pb-[12px] items-center"
      pointerEvents="box-none"
    >
      <LinearGradient
        pointerEvents="none"
        colors={["transparent", "rgba(5, 1, 3, 0.58)", "rgba(5, 1, 3, 0.86)"]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="grow-0 h-[42px] w-full"
        contentContainerStyle={{
          alignItems: "center",
          gap: 16,
          paddingHorizontal: 20,
        }}
      >
        {filters.map((filter) => (
          <FilterChipItem
            key={filter.id}
            filter={filter}
            selected={filter.id === activeFilterId}
            disabled={disabled}
            onSelectFilter={onSelectFilter}
          />
        ))}
      </ScrollView>
      {activeFilterId !== "original" && (
        <IntensityStepper
          intensity={intensity}
          disabled={disabled}
          onChangeIntensity={onChangeIntensity}
        />
      )}
    </Box>
  );
}

export const FilterSelectorBar = React.memo(FilterSelectorBarImpl);
