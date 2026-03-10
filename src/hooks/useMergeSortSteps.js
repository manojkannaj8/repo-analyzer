import { useMemo } from 'react';

export function useMergeSortSteps(initialArray) {
  return useMemo(() => {
    if (!initialArray || initialArray.length === 0) return [];
    
    const steps = [];
    const array = [...initialArray];
    
    // Helper to record a step
    const recordStep = (arr, leftIdx, rightIdx, phase, description) => {
      steps.push({
        array: [...arr],
        activeIndices: { left: leftIdx, right: rightIdx },
        phase, // 'dividing', 'merging', 'comparing', 'swapping', 'done'
        description
      });
    };

    const merge = (arr, left, mid, right) => {
      const leftArr = arr.slice(left, mid + 1);
      const rightArr = arr.slice(mid + 1, right + 1);
      
      let i = 0, j = 0, k = left;
      
      while (i < leftArr.length && j < rightArr.length) {
        // Compare
        recordStep(arr, left + i, mid + 1 + j, 'comparing', `Comparing ${leftArr[i].complexity_score} and ${rightArr[j].complexity_score}`);
        
        if (leftArr[i].complexity_score >= rightArr[j].complexity_score) { // Descending sort
          arr[k] = leftArr[i];
          recordStep(arr, k, -1, 'swapping', `Placing ${leftArr[i].complexity_score} into sorted position`);
          i++;
        } else {
          arr[k] = rightArr[j];
          recordStep(arr, k, -1, 'swapping', `Placing ${rightArr[j].complexity_score} into sorted position`);
          j++;
        }
        k++;
      }
      
      while (i < leftArr.length) {
        arr[k] = leftArr[i];
        recordStep(arr, k, -1, 'swapping', `Placing remaining element ${leftArr[i].complexity_score}`);
        i++;
        k++;
      }
      
      while (j < rightArr.length) {
        arr[k] = rightArr[j];
        recordStep(arr, k, -1, 'swapping', `Placing remaining element ${rightArr[j].complexity_score}`);
        j++;
        k++;
      }
      
      recordStep(arr, left, right, 'merging', `Merged subarray from index ${left} to ${right}`);
    };

    const mergeSort = (arr, left, right) => {
      if (left >= right) return;
      
      const mid = Math.floor((left + right) / 2);
      
      recordStep(arr, left, right, 'dividing', `Dividing array from index ${left} to ${right}`);
      
      mergeSort(arr, left, mid);
      mergeSort(arr, mid + 1, right);
      merge(arr, left, mid, right);
    };

    recordStep(array, 0, array.length - 1, 'start', 'Initial Array');
    
    // Deep copy objects to avoid reference mutation issues if objects are modified
    const clonedArray = array.map(item => ({ ...item }));
    mergeSort(clonedArray, 0, clonedArray.length - 1);
    
    recordStep(clonedArray, 0, clonedArray.length - 1, 'done', 'Sorting Complete');
    
    return steps;
  }, [initialArray]);
}
