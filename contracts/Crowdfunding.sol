// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract Crowdfunding {
    struct Campaign {
        address owner;
        string title;
        string description;
        uint256 target;
        uint256 deadline;
        uint256 amountCollected;
        string image;
        address[] donators;
        uint256[] donations;
    }

    mapping(uint256 => Campaign) public campaigns;
    uint256 public numberOfCampaigns = 0;

    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed owner,
        string title,
        uint256 target
    );

    event DonationReceived(
        uint256 indexed campaignId,
        address indexed donator,
        uint256 amount
    );

    event FundsWithdrawn(
        uint256 indexed campaignId,
        address indexed owner,
        uint256 amount
    );

    function createCampaign(
        string memory _title,
        string memory _description,
        uint256 _target,
        uint256 _deadline,
        string memory _imageUrl
    ) public returns (uint256) {
        Campaign storage campaign = campaigns[numberOfCampaigns];

        require(_deadline > block.timestamp, "The deadline should be a date in the future.");

        campaign.owner = msg.sender;
        campaign.title = _title;
        campaign.description = _description;
        campaign.target = _target;
        campaign.deadline = _deadline;
        campaign.amountCollected = 0;
        campaign.image = _imageUrl;

        emit CampaignCreated(numberOfCampaigns, msg.sender, _title, _target);

        numberOfCampaigns++;

        return numberOfCampaigns - 1;
    }

    function donateToCampaign(uint256 _campaignId) public payable {
        require(_campaignId < numberOfCampaigns, "Campaign does not exist.");
        
        Campaign storage campaign = campaigns[_campaignId];
        
        require(block.timestamp < campaign.deadline, "Campaign has ended.");
        require(msg.value > 0, "Donation amount must be greater than 0.");

        campaign.donators.push(msg.sender);
        campaign.donations.push(msg.value);
        campaign.amountCollected += msg.value;

        emit DonationReceived(_campaignId, msg.sender, msg.value);
    }

    function getDonators(uint256 _campaignId) public view returns (address[] memory, uint256[] memory) {
        require(_campaignId < numberOfCampaigns, "Campaign does not exist.");
        
        return (campaigns[_campaignId].donators, campaigns[_campaignId].donations);
    }

    function getCampaigns() public view returns (Campaign[] memory) {
        Campaign[] memory allCampaigns = new Campaign[](numberOfCampaigns);

        for (uint256 i = 0; i < numberOfCampaigns; i++) {
            Campaign storage item = campaigns[i];
            allCampaigns[i] = item;
        }

        return allCampaigns;
    }

    function getCampaign(uint256 _campaignId) public view returns (
        address owner,
        string memory title,
        string memory description,
        uint256 target,
        uint256 deadline,
        uint256 amountCollected,
        string memory image
    ) {
        require(_campaignId < numberOfCampaigns, "Campaign does not exist.");
        
        Campaign storage campaign = campaigns[_campaignId];
        
        return (
            campaign.owner,
            campaign.title,
            campaign.description,
            campaign.target,
            campaign.deadline,
            campaign.amountCollected,
            campaign.image
        );
    }

    function withdrawFunds(uint256 _campaignId) public {
        require(_campaignId < numberOfCampaigns, "Campaign does not exist.");
        
        Campaign storage campaign = campaigns[_campaignId];
        
        require(msg.sender == campaign.owner, "Only campaign owner can withdraw funds.");
        require(campaign.amountCollected > 0, "No funds to withdraw.");
        require(block.timestamp >= campaign.deadline || campaign.amountCollected >= campaign.target, "Campaign is still active and target not reached.");

        uint256 amount = campaign.amountCollected;
        campaign.amountCollected = 0;

        (bool sent, ) = payable(campaign.owner).call{value: amount}("");
        require(sent, "Failed to send funds.");

        emit FundsWithdrawn(_campaignId, campaign.owner, amount);
    }
}
