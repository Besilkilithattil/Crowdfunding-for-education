
import React from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const QRCodeDonation: React.FC = () => {
  return (
    <Card className="w-60 shadow-md">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-montserrat">Quick Donate</CardTitle>
        <CardDescription>Scan to donate ₹10</CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center pb-2">
        {/* Simple mock QR code using CSS grid */}
        <div className="w-40 h-40 bg-white p-2 border">
          <div className="grid grid-cols-10 grid-rows-10 w-full h-full">
            {Array.from({ length: 100 }).map((_, i) => (
              <div 
                key={i}
                className={`${
                  // Create a QR code pattern (simplified for demo)
                  [0,1,2,3,4,5,6,9,10,16,19,20,30,39,40,50,59,60,70,79,80,90,91,92,93,94,95,96,99,
                   28,38,48,58,68,78,88,22,42,62,82,
                   25,26,27,35,37,45,47,53,54,55,57,63,64,65,67,73,75,83,84,85].includes(i)
                    ? 'bg-black'
                    : 'bg-white'
                }`}
              ></div>
            ))}
          </div>
        </div>
      </CardContent>
      <CardFooter className="pt-0 flex justify-center">
        <div className="text-xs text-center text-gray-500">
          Powered by EduChainSpark<br />
          100% goes to students
        </div>
      </CardFooter>
    </Card>
  );
};

export default QRCodeDonation;
