package com.jobApplication.CompanyMS.comapny.messaging;

import com.jobApplication.CompanyMS.comapny.CompanyService;
import com.jobApplication.CompanyMS.comapny.dto.ReviewMessage;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;

@Service
public class reviewMessageConsumer {
    private final CompanyService companyService;
    public reviewMessageConsumer(CompanyService companyService){
        this.companyService = companyService;
    }
    @RabbitListener(queues = "companyRatingQueue")
    public void consumeMessage(ReviewMessage reviewMessage){
        companyService.updateCompanyRating(reviewMessage);

    }
}
