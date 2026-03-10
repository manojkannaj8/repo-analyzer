"""
merge_sort.py — Custom merge sort implementation (no built-in sort used).

Used for:
  - Sorting files by complexity_score (descending)
  - Sorting commits by date (descending)
  - Sorting modules by dependency_weight (descending)
"""
from typing import TypeVar, Callable, List

T = TypeVar("T")


def merge_sort(items: List[T], key: Callable[[T], any], reverse: bool = False) -> List[T]:
    """
    Recursively sort *items* using merge sort.

    Args:
        items:   The list to sort (not mutated — a new list is returned).
        key:     A callable that extracts a comparison key from each element.
        reverse: If True, sort in descending order (largest key first).

    Returns:
        A new sorted list.
    """
    # Base case: zero or one element is already sorted
    if len(items) <= 1:
        return list(items)

    # Divide
    mid = len(items) // 2
    left = merge_sort(items[:mid], key=key, reverse=reverse)
    right = merge_sort(items[mid:], key=key, reverse=reverse)

    # Conquer (merge)
    return _merge(left, right, key=key, reverse=reverse)


def _merge(left: List[T], right: List[T], key: Callable[[T], any], reverse: bool) -> List[T]:
    """
    Merge two already-sorted lists into a single sorted list.

    Args:
        left:    Sorted left half.
        right:   Sorted right half.
        key:     Comparison key extractor.
        reverse: Descending order flag.

    Returns:
        Merged sorted list.
    """
    result: List[T] = []
    i = j = 0

    while i < len(left) and j < len(right):
        left_key = key(left[i])
        right_key = key(right[j])

        # Choose which element comes first based on sort direction
        if reverse:
            take_left = left_key >= right_key
        else:
            take_left = left_key <= right_key

        if take_left:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1

    # Append any remaining elements
    result.extend(left[i:])
    result.extend(right[j:])
    return result
