-- Drop the existing constraint
ALTER TABLE donations 
DROP CONSTRAINT IF EXISTS donations_payment_method_check;

-- Add the updated constraint with new payment methods
ALTER TABLE donations 
ADD CONSTRAINT donations_payment_method_check 
CHECK (payment_method = ANY (ARRAY[
  'crypto', 
  'upi', 
  'razorpay', 
  'smart-contract', 
  'metamask-direct'
]));