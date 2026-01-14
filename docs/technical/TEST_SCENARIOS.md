# Error Handling Test Scenarios

## Quick Test Checklist

### ✅ Test 1: Pre-Fill Validation
**Steps:**
1. Open any form
2. Scan and generate mappings
3. Navigate away or refresh page
4. Try to fill form
**Expected:** Warning message about stale selectors, re-scan button appears

### ✅ Test 2: Low Confidence Warnings
**Steps:**
1. Provide ambiguous context that doesn't match form well
2. Generate mappings
3. Check review screen
**Expected:** 
- Yellow ⚠️ icons on low-confidence fields
- Border highlighting
- Summary warning: "N field(s) have low confidence"

### ✅ Test 3: Verify Before Fill
**Steps:**
1. Generate mappings
2. Click "Preview Fields" button
**Expected:**
- Green outline appears on all target fields
- Outline fades after 3 seconds
- No values filled

### ✅ Test 4: Successful Fill
**Steps:**
1. Generate mappings with good context
2. Click "Fill All Fields"
**Expected:**
- Green checkmarks (✓) appear on successful fields
- Success summary: "All Fields Filled Successfully!"
- "Start New Form" button appears

### ✅ Test 5: Partial Failure
**Steps:**
1. Generate mappings
2. Manually modify DOM (remove a field)
3. Click "Fill All Fields"
**Expected:**
- Green ✓ on successful fields
- Red ✗ on failed fields
- Summary: "X of Y fields completed"
- Failed fields list shown
- "Retry Failed Fields" button appears

### ✅ Test 6: Retry Logic
**Steps:**
1. Monitor console during fill
2. Look for retry attempts
**Expected:**
- Console logs show attempt numbers
- Exponential backoff delays visible
- Success logged with attempt number

### ✅ Test 7: Data Preservation
**Steps:**
1. Enter context and generate mappings
2. Click fill (let it fail partially)
3. Check if context still available
**Expected:**
- Context/sources NOT cleared
- Can edit and retry
- "Cancel & Edit Context" button available

### ✅ Test 8: ExpandingFieldCard Confidence Display
**Steps:**
1. Use ExpandingFieldCard component with varying confidence values
2. Check visual indicators
**Expected:**
- <70%: Yellow dot, warning banner
- 70-89%: Orange dot, confidence % shown
- 90%+: Green dot, no warning

## Console Commands for Testing

```javascript
// Test retry logic manually
const testRetry = async () => {
    let attempts = 0;
    const fn = async () => {
        attempts++;
        if (attempts < 3) throw new Error('Simulated failure');
        return true;
    };
    const result = await retryWithBackoff(fn, 'Test Field');
    console.log('Result:', result);
};

// Test validation
const testValidation = () => {
    const results = validateFieldSelectors();
    console.log('Validation results:', results);
};

// Simulate low confidence
const testLowConfidence = () => {
    setDrafts([
        { id: 1, label: 'Test Field', value: 'Test', confidence: 65, source: 'Test' }
    ]);
};
```

## Visual Inspection Checklist

- [ ] Yellow borders on low-confidence fields
- [ ] Green checkmarks on successful fills
- [ ] Red X on failed fills
- [ ] Summary modal appears with correct counts
- [ ] Buttons appear/disappear at correct times
- [ ] Error messages are clear and actionable
- [ ] No data loss on any error path
- [ ] Preview mode highlights fields correctly
- [ ] Retry button only shows when needed
- [ ] Confidence percentages display correctly

## Browser Console Log Verification

Expected log sequence for successful fill:
```
[Populate] Validating field selectors...
[Populate] Validation results: {valid: [...], stale: [], changed: false}
[Populate] Starting fill operation...
[Populate] Filling field: Name with value: John Doe
[Populate] Success on attempt 1 for: Name
[Populate] Successfully filled: Name
[Populate] Filling field: Email with value: john@example.com
[Populate] Success on attempt 1 for: Email
[Populate] Successfully filled: Email
[Populate] Fill operation complete. Success: 10 Failed: 0
```

Expected log sequence for failure with retry:
```
[Populate] Filling field: Phone with value: 555-1234
[Populate] Attempt 1/3 failed for Phone: Element not found
[Populate] Attempt 2/3 failed for Phone: Element not found
[Populate] Attempt 3/3 failed for Phone: Element not found
[Populate] All 3 attempts failed for: Phone
[Populate] Failed to fill: Phone
[Populate] Fill operation complete. Success: 9 Failed: 1
```
